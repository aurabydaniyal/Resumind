import React from 'react';
import { Document, Page, Text, View, pdf } from '@react-pdf/renderer';
import { getThemePalette } from '../templates/themeUtils';

export function CoverLetterPdfDocument({ data = {} }) {
  const template = data.selectedTemplate || 'modern';
  const palette = getThemePalette(data.accentColor || '#2563eb');
  const sender = data.senderInfo || {};
  const recipient = data.recipientInfo || {};

  const contacts = [sender.email, sender.phone, sender.location, sender.linkedin, sender.website].filter(Boolean);
  const highlights = Array.isArray(data.keyHighlights) ? data.keyHighlights.filter(Boolean) : [];
  const bodies = Array.isArray(data.bodyParagraphs) ? data.bodyParagraphs.filter(Boolean) : [];

  return (
    <Document title={`${data.title || 'Cover Letter'} - Resumind AI`} author="Resumind AI">
      <Page
        size="A4"
        style={{
          fontFamily: 'Helvetica',
          fontSize: 10,
          lineHeight: 1.5,
          color: '#1e293b',
          flexDirection: template === 'modern' ? 'row' : 'column',
          paddingTop: template === 'modern' || template === 'executive' ? 0 : 42,
          paddingBottom: 40,
          paddingHorizontal: template === 'modern' || template === 'executive' ? 0 : 44
        }}
      >
        {template === 'modern' && (
          <View style={{ width: 8, backgroundColor: palette.primary }} />
        )}

        <View
          style={{
            flex: 1,
            paddingTop: template === 'modern' ? 38 : 0,
            paddingHorizontal: template === 'modern' ? 38 : template === 'executive' ? 40 : 0
          }}
        >
          {/* Header Block */}
          {template === 'executive' ? (
            <View
              style={{
                backgroundColor: palette.darker,
                paddingVertical: 24,
                paddingHorizontal: 40,
                marginHorizontal: -40,
                marginBottom: 24,
                borderBottomWidth: 3,
                borderBottomColor: palette.primary,
                borderBottomStyle: 'solid',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'flex-end'
              }}
            >
              <View>
                <Text style={{ fontSize: 19, fontFamily: 'Helvetica-Bold', color: '#ffffff', textTransform: 'uppercase' }}>
                  {sender.fullName || 'Candidate Name'}
                </Text>
                {(sender.title || data.targetRole) && (
                  <Text style={{ fontSize: 9.5, fontFamily: 'Helvetica-Bold', color: palette.borderLight, marginTop: 2, textTransform: 'uppercase' }}>
                    {sender.title || data.targetRole}
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {contacts.map((c, idx) => (
                  <Text key={idx} style={{ fontSize: 8.2, color: '#e2e8f0', marginBottom: 1.5 }}>
                    {c}
                  </Text>
                ))}
              </View>
            </View>
          ) : template === 'classic' ? (
            <View
              style={{
                borderBottomWidth: 1.5,
                borderBottomColor: palette.primary,
                borderBottomStyle: 'solid',
                paddingBottom: 12,
                marginBottom: 20,
                alignItems: 'center'
              }}
            >
              <Text style={{ fontSize: 19, fontFamily: 'Helvetica-Bold', color: palette.darker, textTransform: 'uppercase', letterSpacing: 1 }}>
                {sender.fullName || 'Candidate Name'}
              </Text>
              {(sender.title || data.targetRole) && (
                <Text style={{ fontSize: 9.5, fontFamily: 'Helvetica-Bold', color: palette.primary, marginTop: 2, textTransform: 'uppercase' }}>
                  {sender.title || data.targetRole}
                </Text>
              )}
              <Text style={{ fontSize: 8.5, color: '#475569', marginTop: 6, textAlign: 'center' }}>
                {contacts.join('  •  ')}
              </Text>
            </View>
          ) : (
            <View
              style={{
                borderBottomWidth: 1.5,
                borderBottomColor: palette.borderLight,
                borderBottomStyle: 'solid',
                paddingBottom: 14,
                marginBottom: 20,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'flex-start'
              }}
            >
              <View>
                <Text style={{ fontSize: 20, fontFamily: 'Helvetica-Bold', color: '#0f172a' }}>
                  {sender.fullName || 'Candidate Name'}
                </Text>
                {(sender.title || data.targetRole) && (
                  <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold', color: palette.primary, marginTop: 2 }}>
                    {sender.title || data.targetRole}
                  </Text>
                )}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {contacts.map((c, idx) => (
                  <Text key={idx} style={{ fontSize: 8.3, color: '#475569', marginBottom: 1.5 }}>
                    {c}
                  </Text>
                ))}
              </View>
            </View>
          )}

          {/* Recipient & Date */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 }}>
            <View>
              <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold', color: '#0f172a' }}>
                {recipient.name || data.hiringManager || 'Hiring Manager'}
              </Text>
              {recipient.title ? <Text style={{ fontSize: 9, color: '#475569' }}>{recipient.title}</Text> : null}
              {(recipient.company || data.companyName) ? (
                <Text style={{ fontSize: 9.2, fontFamily: 'Helvetica-Bold', color: palette.primary }}>
                  {recipient.company || data.companyName}
                </Text>
              ) : null}
              {recipient.location ? <Text style={{ fontSize: 9, color: '#64748b' }}>{recipient.location}</Text> : null}
            </View>
            {data.date ? <Text style={{ fontSize: 9, color: '#64748b' }}>{data.date}</Text> : null}
          </View>

          {/* Subject Line */}
          {data.subjectLine ? (
            <View
              style={{
                backgroundColor: template === 'classic' ? 'transparent' : palette.lightBg,
                paddingVertical: template === 'classic' ? 0 : 7,
                paddingHorizontal: template === 'classic' ? 0 : 10,
                borderLeftWidth: template === 'executive' ? 3 : 0,
                borderLeftColor: palette.primary,
                borderLeftStyle: 'solid',
                marginBottom: 16
              }}
            >
              <Text style={{ fontSize: 10, fontFamily: 'Helvetica-Bold', color: palette.darker }}>
                RE: {data.subjectLine}
              </Text>
            </View>
          ) : null}

          {/* Salutation & Body Paragraphs */}
          <Text style={{ fontFamily: 'Helvetica-Bold', color: '#0f172a', marginBottom: 10 }}>
            {data.salutation || 'Dear Hiring Manager,'}
          </Text>

          {data.openingParagraph ? (
            <Text style={{ marginBottom: 11, color: '#334155', lineHeight: 1.55 }}>
              {data.openingParagraph}
            </Text>
          ) : null}

          {bodies.map((p, idx) => (
            <Text key={idx} style={{ marginBottom: 11, color: '#334155', lineHeight: 1.55 }}>
              {p}
            </Text>
          ))}

          {/* Highlights Box */}
          {highlights.length > 0 && (
            <View
              style={{
                backgroundColor: palette.lightBg,
                borderLeftWidth: 2.5,
                borderLeftColor: palette.primary,
                borderLeftStyle: 'solid',
                padding: 12,
                marginVertical: 10
              }}
            >
              <Text
                style={{
                  fontSize: 8.8,
                  fontFamily: 'Helvetica-Bold',
                  textTransform: 'uppercase',
                  color: palette.dark,
                  marginBottom: 6
                }}
              >
                Key Career Highlights
              </Text>
              {highlights.map((h, i) => (
                <View key={i} style={{ flexDirection: 'row', marginBottom: 4 }}>
                  <View
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: palette.primary,
                      marginRight: 6,
                      marginTop: 5
                    }}
                  />
                  <Text style={{ flex: 1, fontSize: 9.2, color: '#1e293b', lineHeight: 1.45 }}>{h}</Text>
                </View>
              ))}
            </View>
          )}

          {data.closingParagraph ? (
            <Text style={{ marginTop: 6, marginBottom: 16, color: '#334155', lineHeight: 1.55 }}>
              {data.closingParagraph}
            </Text>
          ) : null}

          <View style={{ marginTop: 8 }}>
            <Text style={{ color: '#475569', marginBottom: 14 }}>{data.signOff || 'Sincerely,'}</Text>
            <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#0f172a' }}>
              {sender.fullName || 'Candidate Name'}
            </Text>
            {(sender.title || data.targetRole) && (
              <Text style={{ fontSize: 9, color: palette.primary }}>
                {sender.title || data.targetRole}
              </Text>
            )}
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadCoverLetterPdf(coverData, customFilename) {
  const doc = <CoverLetterPdfDocument data={coverData} />;
  const asPdf = pdf();
  asPdf.updateContainer(doc);
  const blob = await asPdf.toBlob();

  const safeName = (customFilename || coverData.title || coverData.companyName || 'Cover_Letter')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toLowerCase();

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
