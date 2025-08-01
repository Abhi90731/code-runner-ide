// server.js
const express = require('express');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend', 'build'))); // Serve frontend IDE

// GET route for homepage (IDE)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'build', 'index.html'));
});

// POST endpoint for backend execution fallback
app.post('/run', (req, res) => {
  const { language, code, input } = req.body;
    console.log(`[Backend] Received: ${language}`);

  const backendLanguages = ['java', 'cpp', 'c', 'go', 'rust'];
  if (!backendLanguages.includes(language)) {
    return res.status(400).json({ error: 'Language not supported for backend execution' });
  }

  const id = Date.now();
  const tempDir = path.join(__dirname, 'temp_' + id);
  fs.mkdirSync(tempDir);

  const fileMap = {
    java: { filename: 'Main.java', run: 'javac Main.java && java Main' },
    cpp: { filename: 'main.cpp', run: 'g++ main.cpp -o main && ./main' },
    c: { filename: 'main.c', run: 'gcc main.c -o main && ./main' },
    go: { filename: 'main.go', run: 'go run main.go' },
    rust: { filename: 'main.rs', run: 'rustc main.rs && ./main' }
  };

  const { filename, run } = fileMap[language];
  const filePath = path.join(tempDir, filename);
  fs.writeFileSync(filePath, code);
  if (input) fs.writeFileSync(path.join(tempDir, 'input.txt'), input);

  exec(run, { cwd: tempDir }, (err, stdout, stderr) => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    if (err) return res.json({ stdout, stderr });
    return res.json({ stdout });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
