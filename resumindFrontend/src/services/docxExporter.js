import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  BorderStyle
} from 'docx';
import { getThemePalette } from '../components/templates/themeUtils';

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function makeSectionHeading(title, hexColor) {
  const cleanHex = hexColor.replace('#', '');
  return new Paragraph({
    spacing: { before: 220, after: 100 },
    border: {
      bottom: {
        color: cleanHex,
        space: 4,
        style: BorderStyle.SINGLE,
        size: 8
      }
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 22,
        color: cleanHex
      })
    ]
  });
}

export async function downloadResumeDocx(resumeData = {}) {
  const palette = getThemePalette(resumeData.accentColor || '#2563eb');
  const accent = palette.dark.replace('#', '');
  const primary = palette.primary.replace('#', '');
  const p = resumeData.personalInfo || {};

  const contactParts = [p.email, p.phone, p.location, p.linkedin, p.github, p.website].filter(Boolean);
  const children = [];

  // Header
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: p.fullName || 'Candidate Resume',
          bold: true,
          size: 36,
          color: '0F172A'
        })
      ]
    })
  );

  if (resumeData.targetRole) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: resumeData.targetRole,
            bold: true,
            size: 22,
            color: primary
          })
        ]
      })
    );
  }

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 180 },
        children: [
          new TextRun({
            text: contactParts.join('  •  '),
            size: 18,
            color: '475569'
          })
        ]
      })
    );
  }

  // Summary
  if (resumeData.summary) {
    children.push(makeSectionHeading('Professional Summary', accent));
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: resumeData.summary, size: 20, color: '1E293B' })]
      })
    );
  }

  // Skills
  if (Array.isArray(resumeData.skills) && resumeData.skills.length > 0) {
    children.push(makeSectionHeading('Core Skills', accent));
    for (const group of resumeData.skills) {
      const itemsText = Array.isArray(group.items) ? group.items.join(', ') : String(group.items || '');
      if (!itemsText) continue;
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: `${group.category || 'Skills'}: `, bold: true, size: 20, color: '0F172A' }),
            new TextRun({ text: itemsText, size: 20, color: '334155' })
          ]
        })
      );
    }
  }

  // Experience
  if (Array.isArray(resumeData.experience) && resumeData.experience.length > 0) {
    children.push(makeSectionHeading('Professional Experience', accent));
    for (const exp of resumeData.experience) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 30 },
          children: [
            new TextRun({ text: exp.role || 'Role', bold: true, size: 21, color: '0F172A' }),
            new TextRun({
              text: `   |   ${exp.company || ''}${exp.location ? ` (${exp.location})` : ''}`,
              size: 20,
              color: primary
            })
          ]
        })
      );
      if (exp.startDate || exp.endDate || exp.current) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `${exp.startDate || ''} - ${exp.current ? 'Present' : exp.endDate || ''}`,
                italics: true,
                size: 18,
                color: '64748B'
              })
            ]
          })
        );
      }
      for (const b of (exp.bullets || []).filter(Boolean)) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: b, size: 19, color: '334155' })]
          })
        );
      }
    }
  }

  // Projects
  if (Array.isArray(resumeData.projects) && resumeData.projects.length > 0) {
    children.push(makeSectionHeading('Key Projects', accent));
    for (const proj of resumeData.projects) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 30 },
          children: [
            new TextRun({ text: proj.name || 'Project', bold: true, size: 20, color: '0F172A' }),
            ...(proj.link ? [new TextRun({ text: `  (${proj.link})`, size: 18, color: primary })] : [])
          ]
        })
      );
      if (Array.isArray(proj.technologies) && proj.technologies.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: `Technologies: ${proj.technologies.join(', ')}`,
                italics: true,
                size: 18,
                color: primary
              })
            ]
          })
        );
      }
      if (proj.description) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: proj.description, size: 19, color: '334155' })]
          })
        );
      }
    }
  }

  // Education
  if (Array.isArray(resumeData.education) && resumeData.education.length > 0) {
    children.push(makeSectionHeading('Education', accent));
    for (const edu of resumeData.education) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: `${edu.degree || ''} ${edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ''}`.trim(),
              bold: true,
              size: 20,
              color: '0F172A'
            }),
            new TextRun({
              text: ` — ${edu.institution || ''} ${edu.endDate ? `(${edu.endDate})` : ''} ${edu.gpa ? `• GPA: ${edu.gpa}` : ''}`,
              size: 19,
              color: '475569'
            })
          ]
        })
      );
    }
  }

  // Certifications
  if (Array.isArray(resumeData.certifications) && resumeData.certifications.length > 0) {
    children.push(makeSectionHeading('Certifications', accent));
    for (const cert of resumeData.certifications) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [
            new TextRun({ text: cert.name || '', bold: true, size: 19, color: '0F172A' }),
            new TextRun({
              text: `${cert.issuer ? ` — ${cert.issuer}` : ''}${cert.date ? ` (${cert.date})` : ''}`,
              size: 19,
              color: '475569'
            })
          ]
        })
      );
    }
  }

  const doc = new Document({
    sections: [{ properties: {}, children }]
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (resumeData.title || p.fullName || 'Resume')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toLowerCase();
  triggerBlobDownload(blob, `${safeName}.docx`);
}

export async function downloadCoverLetterDocx(coverData = {}) {
  const palette = getThemePalette(coverData.accentColor || '#2563eb');
  const primary = palette.primary.replace('#', '');
  const sender = coverData.senderInfo || {};
  const recipient = coverData.recipientInfo || {};

  const senderContact = [sender.email, sender.phone, sender.location, sender.linkedin, sender.website]
    .filter(Boolean)
    .join('  •  ');

  const children = [
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: sender.fullName || 'Candidate Name',
          bold: true,
          size: 34,
          color: '0F172A'
        })
      ]
    })
  ];

  if (sender.title || coverData.targetRole) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: sender.title || coverData.targetRole,
            bold: true,
            size: 21,
            color: primary
          })
        ]
      })
    );
  }

  if (senderContact) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        border: {
          bottom: { color: primary, space: 6, style: BorderStyle.SINGLE, size: 8 }
        },
        children: [new TextRun({ text: senderContact, size: 18, color: '475569' })]
      })
    );
  }

  if (coverData.date) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 100 },
        children: [new TextRun({ text: coverData.date, size: 19, color: '64748B' })]
      })
    );
  }

  const recipientLines = [
    recipient.name || coverData.hiringManager || 'Hiring Manager',
    recipient.title,
    recipient.company || coverData.companyName,
    recipient.location
  ].filter(Boolean);

  for (const line of recipientLines) {
    children.push(
      new Paragraph({
        spacing: { after: 20 },
        children: [new TextRun({ text: line, bold: line === recipientLines[0], size: 20, color: '1E293B' })]
      })
    );
  }

  if (coverData.subjectLine) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 140 },
        children: [
          new TextRun({
            text: `RE: ${coverData.subjectLine}`,
            bold: true,
            size: 21,
            color: primary
          })
        ]
      })
    );
  }

  if (coverData.salutation) {
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: coverData.salutation, bold: true, size: 20, color: '0F172A' })]
      })
    );
  }

  if (coverData.openingParagraph) {
    children.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [new TextRun({ text: coverData.openingParagraph, size: 20, color: '1E293B' })]
      })
    );
  }

  for (const para of coverData.bodyParagraphs || []) {
    if (!para) continue;
    children.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [new TextRun({ text: para, size: 20, color: '1E293B' })]
      })
    );
  }

  if (Array.isArray(coverData.keyHighlights) && coverData.keyHighlights.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 80, after: 80 },
        children: [
          new TextRun({
            text: 'KEY HIGHLIGHTS',
            bold: true,
            size: 19,
            color: primary
          })
        ]
      })
    );
    for (const h of coverData.keyHighlights.filter(Boolean)) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: [new TextRun({ text: h, size: 19, color: '334155' })]
        })
      );
    }
  }

  if (coverData.closingParagraph) {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 180 },
        children: [new TextRun({ text: coverData.closingParagraph, size: 20, color: '1E293B' })]
      })
    );
  }

  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [new TextRun({ text: coverData.signOff || 'Sincerely,', size: 20, color: '334155' })]
    })
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: sender.fullName || 'Candidate',
          bold: true,
          size: 22,
          color: '0F172A'
        })
      ]
    })
  );

  const doc = new Document({
    sections: [{ properties: {}, children }]
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (coverData.title || coverData.companyName || 'Cover_Letter')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toLowerCase();
  triggerBlobDownload(blob, `${safeName}.docx`);
}
