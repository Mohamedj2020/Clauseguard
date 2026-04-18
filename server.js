require('dotenv').config();

const path = require('path');
const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { analyzeAgreement } = require('./src/analyzer');

const app = express();
const PORT = process.env.PORT || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/vendor/react', express.static(path.join(__dirname, 'node_modules', 'react', 'umd')));
app.use('/vendor/react-dom', express.static(path.join(__dirname, 'node_modules', 'react-dom', 'umd')));
app.use(express.static(path.join(__dirname, 'public')));

function parseBoolean(value) {
  return value === true || value === 'true' || value === '1';
}

async function extractAgreementText(file, fallbackText) {
  const textInput = typeof fallbackText === 'string' ? fallbackText.trim() : '';

  if (file?.buffer?.length) {
    const mimeType = file.mimetype || '';

    if (mimeType.includes('pdf') || file.originalname?.toLowerCase().endsWith('.pdf')) {
      const parsed = await pdfParse(file.buffer);
      const pdfText = parsed?.text?.trim();
      return pdfText || textInput;
    }

    return file.buffer.toString('utf8').trim() || textInput;
  }

  return textInput;
}

app.post('/api/analyze', upload.single('file'), async (req, res) => {
  try {
    const agreementText = await extractAgreementText(req.file, req.body.text);

    if (!agreementText || agreementText.length < 30) {
      return res.status(400).json({
        error: 'Please provide a longer agreement (at least 30 characters) via file upload or text input.'
      });
    }

    const result = await analyzeAgreement({
      agreementText,
      inputLanguage: req.body.inputLanguage || 'English',
      outputLanguage: req.body.outputLanguage || 'English',
      industry: req.body.industry || 'general',
      explainLike18: parseBoolean(req.body.explainLike18)
    });

    return res.json({
      ...result,
      disclaimer: 'This is AI-generated guidance, not legal advice.'
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Unable to analyze agreement at the moment.',
      details: error.message
    });
  }
});

app.get('/{*rest}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`ClauseGuard server running on http://localhost:${PORT}`);
});
