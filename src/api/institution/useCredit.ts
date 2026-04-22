import { Request, Response } from 'express';
import { db } from '../../firebaseAdmin';  // reuse existing admin init
import admin from 'firebase-admin';

export async function handler(req: Request, res: Response) {
  try {
    const { studentUid } = req.body;

    if (!studentUid) {
      return res.status(400).json({ success: false, error: 'Student UID is required' });
    }

    // 1. Find which institution granted this student credit
    const studentDoc = await db.collection('users').doc(studentUid).get();
    if (!studentDoc.exists) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    const studentData = studentDoc.data();
    const institutionId = studentData?.institutionId;
    
    if (!institutionId) {
      return res.status(400).json({ success: false, error: 'Student not associated with any institution' });
    }

    // 2. Decrement userData.institutionalCredits by 1
    await db.collection('users').doc(studentUid).update({
      institutionalCredits: admin.firestore.FieldValue.increment(-1)
    });

    // 3. Increment institutions/{id}/students/{studentUid}.creditsUsed by 1
    const studentRef = db.collection('institutions').doc(institutionId).collection('students').doc(studentUid);
    await studentRef.update({
      creditsUsed: admin.firestore.FieldValue.increment(1)
    });

    // 4. Increment institutions/{id}.creditsUsed, decrement creditsRemaining
    const institutionRef = db.collection('institutions').doc(institutionId);
    await institutionRef.update({
      creditsUsed: admin.firestore.FieldValue.increment(1),
      creditsRemaining: admin.firestore.FieldValue.increment(-1)
    });

    res.json({ success: true, data: { message: 'Credit used successfully' } });
  } catch (err) {
    console.error('Use Credit Error:', err);
    res.status(500).json({ success: false, error: (err as Error).message });
  }
}