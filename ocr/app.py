from flask import Flask, request, jsonify
import cv2
import numpy as np
from PIL import Image
import pytesseract
import io

app = Flask(__name__)

# 🔴 SET TESSERACT PATH (WINDOWS)
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# --------------------------------------------------
# IMAGE PREPROCESSING FUNCTION (CORE OCR BOOST)
# --------------------------------------------------
def preprocess_image(img):
    """Balanced preprocessing pipeline - good accuracy with reasonable speed"""
    
    # 1️⃣ Resize 2.5x (good balance between quality and speed)
    scale_factor = 2.5
    img = cv2.resize(img, None, fx=scale_factor, fy=scale_factor, 
                     interpolation=cv2.INTER_CUBIC)

    # 2️⃣ Convert to grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

    # 3️⃣ Denoise while preserving edges
    denoised = cv2.fastNlMeansDenoising(gray, None, h=9, 
                                         templateWindowSize=7, 
                                         searchWindowSize=21)

    # 4️⃣ Enhance contrast with CLAHE
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8,8))
    contrast = clahe.apply(denoised)

    # 5️⃣ Sharpen text
    kernel_sharpen = np.array([[-1,-1,-1], [-1, 9,-1], [-1,-1,-1]])
    sharpened = cv2.filter2D(contrast, -1, kernel_sharpen)

    # 6️⃣ Adaptive + OTSU combination
    thresh1 = cv2.adaptiveThreshold(sharpened, 255, 
                                     cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                     cv2.THRESH_BINARY, 11, 2)
    _, thresh2 = cv2.threshold(sharpened, 0, 255, 
                               cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    combined = cv2.bitwise_and(thresh1, thresh2)

    # 7️⃣ Light morphological cleanup
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    final = cv2.morphologyEx(combined, cv2.MORPH_CLOSE, kernel)

    return final

# --------------------------------------------------
# OCR API
# --------------------------------------------------
@app.route("/ocr", methods=["POST"])
def ocr_image():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    # Read image
    file = request.files["image"]
    image = Image.open(io.BytesIO(file.read())).convert("RGB")
    img = np.array(image)

    # 🔹 OpenCV preprocessing
    processed = preprocess_image(img)

    # 🔹 Optimized: Use single PSM mode (PSM 6 works best for prescriptions)
    custom_config = """
    --oem 1
    --psm 6
    -l eng
    -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/-%().,:- 
    """
    
    try:
        # Get text only (skip confidence calculation for speed)
        final_text = pytesseract.image_to_string(processed, config=custom_config)
        
        # Quick confidence estimate from text quality
        lines_with_content = [line for line in final_text.split('\n') if line.strip()]
        confidence = min(85, 60 + len(lines_with_content) * 2)  # Estimate based on content
        
    except Exception as e:
        print(f"OCR failed: {e}")
        final_text = ""
        confidence = 0

    return jsonify({
        "text": final_text,
        "confidence": round(confidence, 2)
    })

# --------------------------------------------------
if __name__ == "__main__":
    app.run(port=5001, debug=True)
