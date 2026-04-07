import React from 'react';
import { ResumeData } from '../../types';

interface TemplateProps {
  data: ResumeData;
}

export const CanvasTemplate: React.FC<TemplateProps> = ({ data }) => {
  const PillChip = ({ label, filled = false, chipKey }: { label: string; filled?: boolean; chipKey?: any }) => (
    <span key={chipKey} className={`px-3 py-1 rounded-full text-[9pt] font-medium border ${
      filled 
        ? 'bg-[#7c3aed] text-white border-[#7c3aed]' 
        : 'bg-[#f5f3ff] text-[#7c3aed] border-[#7c3aed]'
    }`}>
      {label.trim()}
    </span>
  );

  return (
    <div className="bg-white text-[#1f2937] font-sans min-h-[1123px] w-full max-w-[794px] mx-auto shadow-lg overflow-hidden" id="resume-preview">
      {/* Lavender Header */}
      <div className="bg-[#f5f3ff] p-10 border-b-[3px] border-[#7c3aed]">
        <h1 className="text-[24pt] font-bold text-[#7c3aed] uppercase tracking-tight mb-1">{data.name || 'Your Name'}</h1>
        <p className="text-[11pt] text-[#7c3aed] font-bold mb-4">{data.title || 'Professional Title'}</p>
        <div className="text-[9pt] text-[#6d28d9] flex gap-4 flex-wrap font-medium">
          <span>{data.phone}</span>
          {data.email && <span>{data.email}</span>}
          {data.address && <span>{data.address}</span>}
          {data.linkedin && <span>{data.linkedin}</span>}
          {data.github && <span>{data.github}</span>}
        </div>
      </div>

      <div className="p-10 space-y-8">
        {/* Summary */}
        {data.about && (
          <section>
            <div className="flex items-center gap-4 mb-3">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Summary</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            <p className="text-[10pt] leading-relaxed text-[#374151] text-center">{data.about}</p>
          </section>
        )}

        {/* Education */}
        {data.education && data.education.length > 0 && (
          <section>
            <div className="flex items-center gap-4 mb-4">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Education</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            {data.education.map((edu, idx) => (
              <div key={idx} className="mb-4">
                <div className="flex justify-between items-baseline mb-1">
                  <span className="font-bold text-[10pt] text-[#111827]">{edu.degree}</span>
                  <span className="text-[9pt] text-[#6b7280] font-medium">{edu.year}</span>
                </div>
                <p className="text-[#7c3aed] text-[10pt] font-bold">{edu.institution}</p>
                <p className="text-[9pt] text-[#7c3aed] font-medium">{edu.grade}</p>
              </div>
            ))}
          </section>
        )}

        {/* Experience */}
        {data.experience && data.experience.length > 0 && (
          <section>
            <div className="flex items-center gap-4 mb-4">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Experience</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            {data.experience.map((exp, idx) => (
              <div key={idx} className="mb-6">
                <div className="flex justify-between items-baseline mb-1">
                  <span className="font-bold text-[10pt] text-[#111827]">{exp.title}</span>
                  <span className="text-[9pt] text-[#6b7280] font-medium">{exp.duration}</span>
                </div>
                <p className="text-[#7c3aed] text-[10pt] font-bold mb-2">{exp.company}</p>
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
          <section>
            <div className="flex items-center gap-4 mb-4">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Projects</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            {data.projects.map((proj, idx) => (
              <div key={idx} className="mb-6">
                <p className="font-bold text-[10pt] text-[#111827] mb-2">{proj.name}</p>
                <div className="flex flex-wrap gap-2 mb-2">
                  {proj.tech.split(',').map((t, i) => <PillChip chipKey={i} label={t} filled />)}
                </div>
                <p className="text-[10pt] text-[#374151]">{proj.description}</p>
              </div>
            ))}
          </section>
        )}

        {/* Skills */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Skills</h2>
            <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
          </div>
          <div className="space-y-4">
            {data.technical_skills && (
              <div className="flex gap-3 items-center">
                <span className="text-[10pt] font-bold text-[#111827] w-24 shrink-0">Tools:</span>
                <div className="flex flex-wrap gap-2">
                  {data.technical_skills.split(',').map((s, i) => <PillChip chipKey={i} label={s} />)}
                </div>
              </div>
            )}
            {data.soft_skills && (
              <div className="flex gap-3 items-center">
                <span className="text-[10pt] font-bold text-[#111827] w-24 shrink-0">Professional:</span>
                <div className="flex flex-wrap gap-2">
                  {data.soft_skills.split(',').map((s, i) => <PillChip chipKey={i} label={s} />)}
                </div>
              </div>
            )}
            {data.languages && (
              <div className="flex gap-3 items-center">
                <span className="text-[10pt] font-bold text-[#111827] w-24 shrink-0">Languages:</span>
                <span className="text-[10pt] text-[#374151]">{data.languages}</span>
              </div>
            )}
          </div>
        </section>

        {/* Certifications */}
        {data.certifications && data.certifications.length > 0 && (
          <section>
            <div className="flex items-center gap-4 mb-4">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Certifications</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            {data.certifications.map((cert, idx) => (
              <div key={idx} className="mb-3">
                <p className="font-bold text-[10pt] text-[#111827]">{cert.name}</p>
                <p className="text-[10pt] text-[#374151]"><span className="text-[#7c3aed] font-bold">{cert.issuer}</span> · {cert.description}</p>
              </div>
            ))}
          </section>
        )}

        {/* Activities */}
        {data.activities && (
          <section>
            <div className="flex items-center gap-4 mb-4">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Activities</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            <ul className="list-disc list-inside text-[10pt] text-[#374151] space-y-1.5 text-center">
              {data.activities.split('\n').filter(a => a.trim()).map((activity, idx) => (
                <li key={idx} className="inline-block px-2">{activity.replace(/^•\s*/, '')}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Declaration */}
        {data.declaration && (
          <section className="mt-12 pt-6 border-t border-[#f5f3ff]">
            <div className="flex items-center gap-4 mb-4">
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
              <h2 className="text-[#7c3aed] text-[11pt] font-bold uppercase tracking-widest">Declaration</h2>
              <span className="h-[1px] bg-[#7c3aed] flex-1"></span>
            </div>
            <p className="text-[10pt] text-[#374151] italic leading-relaxed text-center px-8">
              {data.declaration}
            </p>
            <div className="mt-10 flex justify-between items-end">
              <div className="text-[9pt] text-[#6b7280]">
                <p>Date: ________________</p>
                <p>Place: ________________</p>
              </div>
              <div className="text-center">
                <div className="w-40 border-b border-[#7c3aed] mb-1"></div>
                <p className="text-[10pt] font-bold text-[#7c3aed] uppercase tracking-tight">{data.name}</p>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
