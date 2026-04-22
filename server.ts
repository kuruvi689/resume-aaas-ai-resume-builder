import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import admin from 'firebase-admin';
import dotenv from 'dotenv';
import fs from 'fs';
import { handler as useCreditHandler } from './src/api/institution/useCredit';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const firebaseConfigPath = path.join(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const db = admin.firestore();
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || '',
  key_secret: process.env.RAZORPAY_KEY_SECRET || '',
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Razorpay Webhook
  app.post('/api/razorpay-webhook', express.json(), async (req, res) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const signature = req.headers['x-razorpay-signature'] as string;

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature === expectedSignature) {
      const { event, payload } = req.body;

      if (event === 'order.paid') {
        const orderId = payload.order.entity.id;
        const userId = payload.order.entity.notes?.userId;

        if (userId) {
          await db.collection('users').doc(userId).update({
            isPremium: true
          });
          console.log(`User ${userId} upgraded to premium via Razorpay`);
        }
      }
      res.json({ status: 'ok' });
    } else {
      res.status(400).send('Invalid signature');
    }
  });

  app.use(express.json());

  // API Routes
  app.post('/api/create-razorpay-order', async (req, res) => {
    const { userId, email } = req.body;

    try {
      const options = {
        amount: 9900, // ₹99.00 in paise
        currency: 'INR',
        receipt: `receipt_${userId}_${Date.now()}`,
        notes: {
          userId: userId,
          email: email
        }
      };

      const order = await razorpay.orders.create(options);
      res.json(order);
    } catch (error: any) {
      console.error('Razorpay Error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Institutional API Routes
  const TIERS: Record<string, { credits: number; price: number }> = {
    pilot: { credits: 50, price: 4500 },
    standard: { credits: 200, price: 14000 },
    full: { credits: 400, price: 24000 },
    annual: { credits: 600, price: 33000 },
  };

  // POST /api/institution/create - Create institution and Razorpay order
  app.post('/api/institution/create', async (req, res) => {
    const { name, adminEmail, coordinatorEmail, tier } = req.body;

    try {
      if (!TIERS[tier]) {
        return res.status(400).json({ success: false, error: 'Invalid tier' });
      }

      const tierConfig = TIERS[tier];
      const institutionRef = db.collection('institutions').doc();
      const institutionId = institutionRef.id;

      const razorpayOptions = {
        amount: tierConfig.price * 100,
        currency: 'INR',
        receipt: `inst_${institutionId}_${Date.now()}`,
        notes: {
          institutionId: institutionId,
          adminEmail: adminEmail,
          tier: tier
        }
      };

      const order = await razorpay.orders.create(razorpayOptions);

      await institutionRef.set({
        id: institutionId,
        name,
        adminEmail,
        coordinatorEmail,
        coordinatorId: '',
        creditsPurchased: tierConfig.credits,
        creditsUsed: 0,
        creditsRemaining: tierConfig.credits,
        tier,
        tierPrice: tierConfig.price,
        status: 'pending',
        razorpayOrderId: order.id,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000))
      });

      res.json({ success: true, data: order });
    } catch (error: any) {
      console.error('Institution Create Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

// POST /api/institution/verify-payment - Verify Razorpay payment and activate institution
   app.post('/api/institution/verify-payment', async (req, res) => {
     const { razorpayPaymentId, razorpayOrderId, razorpaySignature, institutionId } = req.body;

     try {
       const secret = process.env.RAZORPAY_KEY_SECRET || '';
       const expectedSignature = crypto
         .createHmac('sha256', secret)
         .update(`${razorpayOrderId}|${razorpayPaymentId}`)
         .digest('hex');

       if (expectedSignature !== razorpaySignature) {
         return res.status(400).json({ success: false, error: 'Invalid signature' });
       }

       const institutionRef = db.collection('institutions').doc(institutionId);
       const institutionDoc = await institutionRef.get();

       if (!institutionDoc.exists) {
         return res.status(404).json({ success: false, error: 'Institution not found' });
       }

       const institutionData = institutionDoc.data();

       // Create/update coordinator
       const coordinatorQuery = await db.collection('coordinators')
         .where('email', '==', institutionData?.coordinatorEmail)
         .limit(1)
         .get();

       let coordinatorId = '';
       if (coordinatorQuery.empty) {
         const coordinatorRef = db.collection('coordinators').doc();
         coordinatorId = coordinatorRef.id;
         await coordinatorRef.set({
           uid: coordinatorId,
           email: institutionData?.coordinatorEmail,
           displayName: institutionData?.coordinatorEmail.split('@')[0],
           institutionsReferred: [institutionId],
           commissionOwed: institutionData?.tierPrice * 0.10,
           commissionPaid: 0,
           createdAt: admin.firestore.FieldValue.serverTimestamp()
         });
       } else {
         coordinatorId = coordinatorQuery.docs[0].id;
         const coordinatorRef = db.collection('coordinators').doc(coordinatorId);
         const currentOwed = coordinatorQuery.docs[0].data().commissionOwed || 0;
         await coordinatorRef.update({
           institutionsReferred: admin.firestore.FieldValue.arrayUnion(institutionId),
           commissionOwed: currentOwed + (institutionData?.tierPrice * 0.10)
         });
       }

       // Find the admin user by adminEmail and set their role and institutionId
       const adminUserQuery = await db.collection('users')
         .where('email', '==', institutionData?.adminEmail)
         .limit(1)
         .get();

       if (!adminUserQuery.empty) {
         await adminUserQuery.docs[0].ref.update({
           role: 'institutionAdmin',
           institutionId: institutionId
         });
       }

       // Find the coordinator user by coordinatorEmail and set their role and coordinatorDocId
       const coordUserQuery = await db.collection('users')
         .where('email', '==', institutionData?.coordinatorEmail)
         .limit(1)
         .get();

       if (!coordUserQuery.empty) {
         await coordUserQuery.docs[0].ref.update({
           role: 'coordinator',
           coordinatorDocId: coordinatorId
         });
       }

       // Activate institution
       await institutionRef.update({
         status: 'active',
         coordinatorId: coordinatorId
       });

       res.json({
         success: true,
         data: { creditsGranted: institutionData?.creditsPurchased }
       });
     } catch (error: any) {
       console.error('Institution Verify Payment Error:', error);
       res.status(500).json({ success: false, error: error.message });
     }
   });

// GET /api/institution/:id/stats - Get institution stats
   app.get('/api/institution/:id/stats', async (req, res) => {
     const { id } = req.params;

     try {
       const institutionDoc = await db.collection('institutions').doc(id).get();
       if (!institutionDoc.exists) {
         return res.status(404).json({ success: false, error: 'Institution not found' });
       }

       const data = institutionDoc.data();
       const studentsSnapshot = await db.collection('institutions').doc(id).collection('students').get();

       res.json({
         success: true,
         data: {
           creditsPurchased: data?.creditsPurchased || 0,
           creditsUsed: data?.creditsUsed || 0,
           creditsRemaining: data?.creditsRemaining || 0,
           studentCount: studentsSnapshot.size,
           expiresAt: data?.expiresAt?.toMillis() || null
         }
       });
     } catch (error: any) {
       console.error('Institution Stats Error:', error);
       res.status(500).json({ success: false, error: error.message });
     }
   });

  // POST /api/institution/:id/grant-credit - Grant credit to student
  app.post('/api/institution/:id/grant-credit', async (req, res) => {
    const { id } = req.params;
    const { studentEmail, credits = 1 } = req.body;

    try {
      const institutionRef = db.collection('institutions').doc(id);
      const institutionDoc = await institutionRef.get();

      if (!institutionDoc.exists) {
        return res.status(404).json({ success: false, error: 'Institution not found' });
      }

      const institutionData = institutionDoc.data();
      if ((institutionData?.creditsRemaining || 0) < credits) {
        return res.status(400).json({ success: false, error: 'Insufficient credits' });
      }

      // Find or create student user
      const userQuery = await db.collection('users').where('email', '==', studentEmail).limit(1).get();
      let studentUid = '';

      if (userQuery.empty) {
        // Student doesn't exist yet, create placeholder
        const studentRef = db.collection('users').doc();
        studentUid = studentRef.id;
        await studentRef.set({
          uid: studentUid,
          email: studentEmail,
          displayName: studentEmail.split('@')[0],
          institutionalCredits: credits,
          institutionId: id,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      } else {
        studentUid = userQuery.docs[0].id;
        const currentCredits = userQuery.docs[0].data().institutionalCredits || 0;
        await db.collection('users').doc(studentUid).update({
          institutionalCredits: currentCredits + credits,
          institutionId: id
        });
      }

      // Add to institution students subcollection
      await institutionRef.collection('students').doc(studentUid).set({
        uid: studentUid,
        email: studentEmail,
        creditsGranted: credits,
        creditsUsed: 0,
        joinedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      // Deduct from institution
      await institutionRef.update({
        creditsUsed: admin.firestore.FieldValue.increment(credits),
        creditsRemaining: admin.firestore.FieldValue.increment(-credits)
      });

      res.json({
        success: true,
        data: { institutionCreditsRemaining: (institutionData?.creditsRemaining || 0) - credits }
      });
    } catch (error: any) {
      console.error('Grant Credit Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

// GET /api/institution/:id/students - Get paginated student list
   app.get('/api/institution/:id/students', async (req, res) => {
     const { id } = req.params;
     const { page = '1', limit = '20' } = req.query;

     try {
       const pageNum = parseInt(page as string);
       const limitNum = parseInt(limit as string);
       const offset = (pageNum - 1) * limitNum;

       const studentsSnapshot = await db.collection('institutions').doc(id)
         .collection('students')
         .orderBy('joinedAt', 'desc')
         .limit(limitNum)
         .get();

       const students = studentsSnapshot.docs.map(doc => ({
         uid: doc.data().uid,
         email: doc.data().email,
         creditsGranted: doc.data().creditsGranted,
         creditsUsed: doc.data().creditsUsed,
         resumesExported: doc.data().creditsUsed || 0,
         joinedAt: doc.data().joinedAt?.toMillis() || null
       }));

       res.json({ success: true, data: { students, page: pageNum, hasMore: students.length === limitNum } });
     } catch (error: any) {
       console.error('Institution Students Error:', error);
       res.status(500).json({ success: false, error: error.message });
     }
   });

  // GET /api/coordinator/:id/commissions - Get coordinator commission info
  app.get('/api/coordinator/:id/commissions', async (req, res) => {
    const { id } = req.params;

    try {
      const coordinatorDoc = await db.collection('coordinators').doc(id).get();
      if (!coordinatorDoc.exists) {
        return res.status(404).json({ success: false, error: 'Coordinator not found' });
      }

      const coordinatorData = coordinatorDoc.data();
      const institutionIds = coordinatorData?.institutionsReferred || [];

      // Fetch institution details
      const institutions = await Promise.all(
        institutionIds.map(async (instId: string) => {
          const instDoc = await db.collection('institutions').doc(instId).get();
          if (!instDoc.exists) return null;
          const data = instDoc.data();
          return {
            institutionId: instId,
            name: data?.name,
            tier: data?.tier,
            tierPrice: data?.tierPrice,
            createdAt: data?.createdAt
          };
        })
      );

      const validInstitutions = institutions.filter(i => i !== null);
      const totalRevenue = validInstitutions.reduce((sum: number, i: any) => sum + (i.tierPrice || 0), 0);

      res.json({
        success: true,
        data: {
          institutionsReferred: validInstitutions,
          commissionOwed: coordinatorData?.commissionOwed || 0,
          commissionPaid: coordinatorData?.commissionPaid || 0,
          totalRevenueGenerated: totalRevenue
        }
      });
    } catch (error: any) {
      console.error('Coordinator Commissions Error:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

   // POST /api/admin/payout - Mark commission as paid
   app.post('/api/admin/payout', async (req, res) => {
     const { coordinatorId, amount } = req.body;

     // Verify Firebase ID token and check admin role
     const authHeader = req.headers.authorization;
     if (!authHeader?.startsWith('Bearer ')) {
       return res.status(401).json({ success: false, error: 'Unauthorized' });
     }
     
     try {
       const token = authHeader.split('Bearer ')[1];
       const decoded = await admin.auth().verifyIdToken(token);
       const callerDoc = await db.collection('users').doc(decoded.uid).get();
       
       if (callerDoc.data()?.role !== 'admin' && decoded.email !== 'ssivanesh544@gmail.com') {
         return res.status(403).json({ success: false, error: 'Forbidden' });
       }
     } catch {
       return res.status(401).json({ success: false, error: 'Invalid token' });
     }

     try {
       const coordinatorRef = db.collection('coordinators').doc(coordinatorId);
       const coordinatorDoc = await coordinatorRef.get();

       if (!coordinatorDoc.exists) {
         return res.status(404).json({ success: false, error: 'Coordinator not found' });
       }

       const currentPaid = coordinatorDoc.data()?.commissionPaid || 0;
       await coordinatorRef.update({
         commissionPaid: currentPaid + amount
       });

       res.json({ success: true, data: { commissionPaid: currentPaid + amount } });
     } catch (error: any) {
       console.error('Admin Payout Error:', error);
       res.status(500).json({ success: false, error: error.message });
     }
   });

   // POST /api/institution/use-credit - Use institutional credit for student
   app.post('/api/institution/use-credit', useCreditHandler);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
