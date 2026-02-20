const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Storage for work samples
const workSamplesStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'bidmaster/work_samples',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1000, height: 1000, crop: 'limit' }]
    },
});

// Storage for company documents
const companyDocumentsStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'bidmaster/company_documents',
        allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
    },
});

// Storage for profile images
const profileImageStorage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'bidmaster/profile_images',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    },
});

// Create multers
const upload = multer({
    storage: workSamplesStorage, // Default, but overridden by fields/single if needed
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB general limit
});

const uploadWorkSamples = multer({
    storage: workSamplesStorage,
    limits: { fileSize: 5 * 1024 * 1024 }
}).array('work_samples', 5);

const uploadCompanyDocuments = multer({
    storage: companyDocumentsStorage,
    limits: { fileSize: 10 * 1024 * 1024 }
}).array('company_documents', 5);

const uploadProfileImage = multer({
    storage: profileImageStorage,
    limits: { fileSize: 2 * 1024 * 1024 }
}).single('profile_image');

// Combined for Company Registration
const uploadProviderRegistration = multer({
    storage: workSamplesStorage, // We can't specify multiple storages here easily with standard multer fields
    // Workaround: We'll use workSamplesStorage as default and handle the routing in params if needed, 
    // but CloudinaryStorage doesn't easily support dynamic folders per field in Fields.
    // However, the prompt asks for upload.fields(). Let's use a common storage or separate uploads if needed.
    // Standard approach for fields() with CloudinaryStorage:
    limits: { fileSize: 10 * 1024 * 1024 }
}).fields([
    { name: 'work_samples', maxCount: 5 },
    { name: 'company_documents', maxCount: 5 }
]);

module.exports = {
    uploadWorkSamples,
    uploadCompanyDocuments,
    uploadProfileImage,
    uploadProviderRegistration
};
