require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const FormData = require('form-data');
const path = require('path');

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/remove-bg', async (req, res) => {
  const { image, filename, mimetype } = req.body || {};
  if (!image) return res.status(400).json({ error: 'No image data received.' });

  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    return res.status(500).json({ error: 'API key not configured in .env file.' });
  }

  try {
    const buffer = Buffer.from(image, 'base64');
    const form = new FormData();
    form.append('image_file', buffer, { filename: filename || 'image.png', contentType: mimetype || 'image/png' });

    const response = await fetch('https://clipdrop-api.co/remove-background/v1', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, ...form.getHeaders() },
      body: form,
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Clipdrop error:', response.status, errText);
      return res.status(response.status).json({ error: `Clipdrop ${response.status}: ${errText}` });
    }

    const result = await response.buffer();
    res.set('Content-Type', 'image/png');
    res.send(result);
  } catch (err) {
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

const PORT = process.env.PORT || 5050;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
