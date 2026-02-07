const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const { processPrescriptionText } = require("./nlp");

const app = express();
app.use(cors());

const upload = multer({ dest: "uploads/" });

app.post("/ocr", upload.single("image"), async (req, res) => {
  try {
    const formData = new FormData();
    formData.append(
      "image",
      fs.createReadStream(req.file.path)
    );

    const response = await axios.post(
      "http://localhost:5001/ocr",
      formData,
      {
        headers: formData.getHeaders(),
      }
    );

    fs.unlinkSync(req.file.path); // clean temp file

    // 🔥 Apply NLP post-processing
    const ocrText = response.data.text;
    const ocrConfidence = response.data.confidence || null;
    const nlpResult = processPrescriptionText(ocrText);

    // Return flattened structure: { rawText, sections, stats, confidence }
    res.json({
      rawText: nlpResult.rawText,
      sections: nlpResult.sections,
      stats: nlpResult.stats,
      confidence: ocrConfidence,
      success: nlpResult.success
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: "OCR failed" });
  }
});

app.listen(5000, () => {
  console.log("Node server running on http://localhost:5000");
});
