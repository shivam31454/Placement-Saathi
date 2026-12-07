const express = require('express');
const multer = require('multer');
const { analyzeResume } = require('../controllers/resume');
const path = require('path');
const fs = require('fs');

const router = express.Router();
const { protect } = require('../middleware/auth');

// Setup Uploads Directory
const uploadDir = path.resolve(__dirname, '../uploads');
const ensureUploadDir = () => {
    fs.mkdirSync(uploadDir, { recursive: true });
};
ensureUploadDir();

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        try {
            ensureUploadDir();
            cb(null, uploadDir);
        } catch (err) {
            cb(err);
        }
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error('Only PDF files are allowed!'), false);
        }
    }
});

router.use(protect);
router.post('/analyze', upload.single('resume'), analyzeResume);

module.exports = router;
