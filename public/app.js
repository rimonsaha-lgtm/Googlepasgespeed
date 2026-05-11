const form = document.querySelector('#analyzeForm');
const input = document.querySelector('#urlInput');
const button = document.querySelector('#submitButton');
const statusBox = document.querySelector('#status');
const resultSection = document.querySelector('#result');
const testedUrl = document.querySelector('#testedUrl');
const mobileScore = document.querySelector('#mobileScore');
const desktopScore = document.querySelector('#desktopScore');
const timestamp = document.querySelector('#timestamp');
const pdfLink = document.querySelector('#pdfLink');

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  setLoading(true);
  setStatus('Running PageSpeed in headless Playwright. This can take a few minutes.');
  resultSection.hidden = true;

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: input.value }),
    });
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || 'Analysis failed.');
    }

    renderResult(payload.result);
    setStatus('Analysis complete.');
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    setLoading(false);
  }
});

function renderResult(result) {
  testedUrl.textContent = result.testedUrl;
  mobileScore.textContent = result.mobileScore || 'N/A';
  desktopScore.textContent = result.desktopScore || 'N/A';
  timestamp.textContent = `Generated ${new Date(result.timestamp).toLocaleString()}`;
  pdfLink.href = result.pdfUrl;
  resultSection.hidden = false;
}

function setLoading(isLoading) {
  button.disabled = isLoading;
  button.textContent = isLoading ? 'Analyzing' : 'Analyze';
}

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle('error', isError);
}
