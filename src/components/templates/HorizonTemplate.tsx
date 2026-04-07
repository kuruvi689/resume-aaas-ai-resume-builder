import React from 'react';
import { ResumeData } from '../../types';

interface TemplateProps {
  data: ResumeData;
}

export const HorizonTemplate: React.FC<TemplateProps> = ({ data }) => {
  const SkillChip = ({ label, chipKey }: { label: string; chipKey?: any }) => (
    <span key={chipKey} className="bg-[#f0f4ff] border border-[#1a56db] text-[#1a56db] px-2 py-0.5 rounded text-[9pt] font-medium">
      {label.trim()}
    </span>
  );

  return (
    <div className="bg-white text-[#1f2937] p-10 font-sans min-h-[1123px] w-full max-w-[794px] mx-auto shadow-lg" id="resume-preview">
      {/* Header */}
      <div className="border-l-[5px] border-[#1a56db] pl-6 mb-8">
        <h1 className="text-[24pt] font-bold text-[#111827] uppercase tracking-tight leading-none mb-2">
          {data.name || 'Your Name'}
        </h1>
        <p className="text-[11pt] text-[#1a56db] font-bold mb-3 uppercase tracking-wider">
          {data.title || 'Professional Title'}
        </p>
        <div className="text-[9pt] text-[#4b5563] flex gap-4 flex-wrap">
          <span>{data.phone}</span>
          {data.email && <span>{data.email}</span>}
          {data.address && <span>{data.address}</span>}
          {data.linkedin && <span>{data.linkedin}</span>}
          {data.github && <span>{data.github}</span>}
        </div>
      </div>

      <div className="border-b border-[#e5e7eb] mb-8"></div>

      {/* Summary */}
      {data.about && (
        <section className="mb-8">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-3 inline-block">
            Summary
          </h2>
          <p className="text-[10pt] leading-relaxed text-[#374151]">{data.about}</p>
        </section>
      )}

      {/* Education */}
      {data.education && data.education.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-3 inline-block">
            Education
          </h2>
          {data.education.map((edu, idx) => (
            <div key={idx} className="mb-4">
              <div className="flex justify-between items-baseline mb-1">
                <span className="font-bold text-[10pt] text-[#111827]">{edu.degree}</span>
                <span className="text-[9pt] text-[#6b7280] font-medium">{edu.year}</span>
              </div>
              <p className="text-[#1a56db] text-[10pt] font-medium">{edu.institution}</p>
              <p className="text-[9pt] text-[#4b5563]">{edu.grade}</p>
            </div>
          ))}
        </section>
      )}

      {/* Experience */}
      {data.experience && data.experience.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-3 inline-block">
            Experience
          </h2>
          {data.experience.map((exp, idx) => (
            <div key={idx} className="mb-6">
              <div className="flex justify-between items-baseline mb-1">
                <span className="font-bold text-[10pt] text-[#111827]">{exp.title}</span>
                <span className="text-[9pt] text-[#6b7280] font-medium">{exp.duration}</span>
              </div>
              <p className="text-[#1a56db] text-[10pt] font-bold mb-2">{exp.company}</p>
              <ul className="list-disc list-inside text-[10pt] text-[#374151] space-y-1.5">
                {exp.bullets.split('\n').filter(b => b.trim()).map((bullet, bIdx) => (
                  <li key={bIdx} className="pl-1">{bullet.replace(/^•\s*/, '')}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Projects */}
      {data.projects && data.projects.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-3 inline-block">
            Projects
          </h2>
          {data.projects.map((proj, idx) => (
            <div key={idx} className="mb-4">
              <p className="text-[10pt] text-[#111827]">
                <span className="font-bold">{proj.name}</span> · <span className="text-[#1a56db] font-medium">{proj.tech}</span>
              </p>
              <p className="text-[10pt] text-[#374151] mt-1">{proj.description}</p>
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      <section className="mb-8">
        <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-4 inline-block">
          Skills
        </h2>
        <div className="space-y-4">
          {data.technical_skills && (
            <div className="flex gap-3 items-start">
              <span className="text-[10pt] font-bold text-[#111827] w-24 shrink-0">Technical:</span>
              <div className="flex flex-wrap gap-2">
                {data.technical_skills.split(',').map((s, i) => <SkillChip chipKey={i} label={s} />)}
              </div>
            </div>
          )}
          {data.soft_skills && (
            <div className="flex gap-3 items-start">
              <span className="text-[10pt] font-bold text-[#111827] w-24 shrink-0">Professional:</span>
              <div className="flex flex-wrap gap-2">
                {data.soft_skills.split(',').map((s, i) => <SkillChip chipKey={i} label={s} />)}
              </div>
            </div>
          )}
          {data.languages && (
            <div className="flex gap-3 items-start">
              <span className="text-[10pt] font-bold text-[#111827] w-24 shrink-0">Languages:</span>
              <span className="text-[10pt] text-[#374151]">{data.languages}</span>
            </div>
          )}
        </div>
      </section>

      {/* Certifications */}
      {data.certifications && data.certifications.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-3 inline-block">
            Certifications
          </h2>
          {data.certifications.map((cert, idx) => (
            <div key={idx} className="mb-3">
              <p className="font-bold text-[10pt] text-[#111827]">{cert.name}</p>
              <p className="text-[10pt] text-[#374151]">
                <span className="text-[#1a56db] font-medium">{cert.issuer}</span> · {cert.description}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Activities */}
      {data.activities && (
        <section className="mb-8">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest border-b-2 border-[#1a56db] pb-1 mb-3 inline-block">
            Activities
          </h2>
          <ul className="list-disc list-inside text-[10pt] text-[#374151] space-y-1.5">
            {data.activities.split('\n').filter(a => a.trim()).map((activity, idx) => (
              <li key={idx} className="pl-1">{activity.replace(/^•\s*/, '')}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Declaration */}
      {data.declaration && (
        <section className="mt-12 pt-6 border-t border-[#e5e7eb]">
          <h2 className="text-[#1a56db] text-[11pt] font-bold uppercase tracking-widest mb-3">Declaration</h2>
          <p className="text-[10pt] text-[#374151] italic leading-relaxed">
            {data.declaration}
          </p>
          <div className="mt-10 flex justify-between items-end">
            <div className="text-[9pt] text-[#4b5563]">
              <p>Date: ________________</p>
              <p>Place: ________________</p>
            </div>
            <div className="text-center">
              <div className="w-48 border-b border-[#1a56db] mb-1"></div>
              <p className="text-[10pt] font-bold text-[#111827] uppercase tracking-wider">{data.name}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
