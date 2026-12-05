const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const CoverLetterFirebaseModel = new FirebaseBaseModel({
  name: 'CoverLetter',
  collectionName: 'coverletters',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    title: 'Tailored Cover Letter',
    targetRole: '',
    companyName: '',
    hiringManager: '',
    selectedTemplate: 'modern',
    accentColor: '#2563eb',
    tone: 'professional',
    senderInfo: {
      fullName: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      website: ''
    },
    date: '',
    recipientInfo: {
      name: 'Hiring Manager',
      title: '',
      company: '',
      location: ''
    },
    subjectLine: '',
    salutation: 'Dear Hiring Manager,',
    openingParagraph: '',
    bodyParagraphs: [],
    keyHighlights: [],
    closingParagraph: '',
    signOff: 'Sincerely,'
  })
});

module.exports = CoverLetterFirebaseModel;
