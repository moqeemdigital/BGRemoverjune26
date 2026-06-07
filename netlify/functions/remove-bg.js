const fetch = require('node-fetch');
const FormData = require('form-data');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const apiKey = process.env.CLIPDROP_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'CLIPDROP_API_KEY not set in Netlify environment variables.' }) };
  }

  let parsed;
  try {
    parsed = JSON.parse(event.body);
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request body.' }) };
  }

  const { image, filename, mimetype } = parsed;
  if (!image) {
    return { statusCode: 400, body: JSON.stringify({ error: 'No image data received.' }) };
  }

  try {
    const buffer = Buffer.from(image, 'base64');
    const form = new FormData();
    form.append('image_file', buffer, {
      filename: filename || 'image.png',
      contentType: mimetype || 'image/png',
    });

    const response = await fetch('https://clipdrop-api.co/remove-background/v1', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, ...form.getHeaders() },
      body: form,
    });

    if (!response.ok) {
      const errText = await response.text();
      return {
        statusCode: response.status,
        body: JSON.stringify({ error: `Clipdrop error ${response.status}: ${errText}` }),
      };
    }

    const arrayBuffer = await response.arrayBuffer();
    const resultBuffer = Buffer.from(arrayBuffer);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'image/png' },
      body: resultBuffer.toString('base64'),
      isBase64Encoded: true,
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Internal server error.' }),
    };
  }
};
