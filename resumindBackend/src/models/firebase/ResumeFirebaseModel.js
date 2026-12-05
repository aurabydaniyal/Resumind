const { FirebaseBaseModel } = require('./FirebaseBaseModel');

const ResumeFirebaseModel = new FirebaseBaseModel({
  name: 'Resume',
  collectionName: 'resumes',
  dateFields: ['createdAt', 'updatedAt'],
  defaults: () => ({
    title: 'My Professional Resume',
    targetRole: '',
    selectedTemplate: 'classic',
    accentColor: '#2563eb',
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      website: '',
      github: ''
    },
    summary: '',
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    targetJobDescription: ''
  })
});

module.exports = ResumeFirebaseModel;
