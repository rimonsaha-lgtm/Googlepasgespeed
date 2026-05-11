function normalizeHttpUrl(rawUrl) {
  const value = String(rawUrl || '').trim();

  if (!value) {
    throw new Error('URL is required.');
  }

  try {
    const parsedUrl = new URL(value);

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      throw new Error('Only http and https URLs are supported.');
    }

    return parsedUrl.toString();
  } catch (error) {
    throw new Error(`Invalid URL: "${value}". ${error.message}`);
  }
}

module.exports = { normalizeHttpUrl };
