import { useState } from "react";
import "./App.css";

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [rawText, setRawText] = useState("");
  const [structured, setStructured] = useState(null);
  const [editableData, setEditableData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [ocrConfidence, setOcrConfidence] = useState(null);
  const [showVerified, setShowVerified] = useState(false);

  const generateText = async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("image", selectedFile);

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/ocr", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      
      // Backend returns: { rawText, sections, stats }
      setRawText(data.rawText || "");
      setStructured(data || null);
      setEditableData(JSON.parse(JSON.stringify(data.sections || null))); // Deep copy
      setOcrConfidence(data.confidence || null);
      setShowVerified(false);
    } catch (error) {
      alert("OCR failed: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      <h2>Medical Prescription OCR Demo</h2>

      <input
        type="file"
        accept="image/*"
        onChange={(e) => setSelectedFile(e.target.files[0])}
      />

      <br />

      <button onClick={generateText} disabled={!selectedFile || isLoading}>
        {isLoading ? "Processing..." : "Generate Text"}
      </button>

      <br /><br />

      {structured && !showVerified && (
        <>
          <div className="stats">
            <p>📊 <strong>Analysis:</strong> {structured.stats?.totalLines} lines, {structured.stats?.medicinesFound} medicines detected
            {ocrConfidence && <span style={{marginLeft: '20px'}}>🎯 <strong>OCR Confidence:</strong> {ocrConfidence}%</span>}
            {editableData?.unclassified?.length > 0 && (
              <span style={{marginLeft: '20px', color: '#FF6F00'}}>⚠️ <strong>{editableData.unclassified.length} unclassified lines need review</strong></span>
            )}
            </p>
          </div>

          {/* RAW TEXT */}
          <div className="section">
            <h3>📄 Raw OCR Text (Editable)</h3>
            <textarea 
              value={rawText} 
              onChange={(e) => setRawText(e.target.value)}
              rows={10}
              style={{width: '100%', fontFamily: 'monospace', padding: '10px'}}
            />
          </div>

          {/* PATIENT INFO - ALWAYS SHOW */}
          <div className="section">
            <h3>👤 Patient Info</h3>
              <textarea
              value={editableData?.patientInfo ? editableData.patientInfo.join('\n') : ''}
              onChange={(e) => setEditableData({
                ...editableData,
                patientInfo: e.target.value.split('\n').filter(line => line.trim())
              })}
              rows={4}
              style={{width: '100%', padding: '10px', fontFamily: 'monospace'}}
              placeholder="Patient information lines..."
            />
          </div>

          {/* MEDICINES TABLE - ALWAYS SHOW */}
          <div className="section">
            <h3>💊 Medicines</h3>
            {editableData?.medicines?.length > 0 ? (
              <div style={{overflowX: 'auto'}}>
                <table style={{width: '100%', borderCollapse: 'collapse'}}>
                  <thead>
                    <tr style={{backgroundColor: '#FF9800', color: 'white'}}>
                      <th style={{padding: '10px', border: '1px solid #ddd'}}>#</th>
                      <th style={{padding: '10px', border: '1px solid #ddd'}}>Medicine Name</th>
                      <th style={{padding: '10px', border: '1px solid #ddd'}}>Dosage</th>
                      <th style={{padding: '10px', border: '1px solid #ddd'}}>Timing</th>
                      <th style={{padding: '10px', border: '1px solid #ddd'}}>Duration</th>
                      <th style={{padding: '10px', border: '1px solid #ddd'}}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {editableData.medicines.map((med, index) => (
                      <tr key={index} style={{backgroundColor: index % 2 === 0 ? '#fff' : '#f9f9f9'}}>
                        <td style={{padding: '8px', border: '1px solid #ddd', textAlign: 'center'}}>{index + 1}</td>
                        <td style={{padding: '8px', border: '1px solid #ddd'}}>
                          <input
                            type="text"
                            value={med.name || ''}
                            onChange={(e) => {
                              const newMeds = [...editableData.medicines];
                              newMeds[index].name = e.target.value;
                              setEditableData({...editableData, medicines: newMeds});
                            }}
                            style={{width: '100%', padding: '5px', border: '1px solid #ccc'}}
                          />
                        </td>
                        <td style={{padding: '8px', border: '1px solid #ddd'}}>
                          <input
                            type="text"
                            value={med.dosage || ''}
                            onChange={(e) => {
                              const newMeds = [...editableData.medicines];
                              newMeds[index].dosage = e.target.value;
                              setEditableData({...editableData, medicines: newMeds});
                            }}
                            style={{width: '100%', padding: '5px', border: '1px solid #ccc'}}
                            placeholder="e.g., 1-0-1"
                          />
                        </td>
                        <td style={{padding: '8px', border: '1px solid #ddd'}}>
                          <input
                            type="text"
                            value={med.timing || ''}
                            onChange={(e) => {
                              const newMeds = [...editableData.medicines];
                              newMeds[index].timing = e.target.value;
                              setEditableData({...editableData, medicines: newMeds});
                            }}
                            style={{width: '100%', padding: '5px', border: '1px solid #ccc'}}
                            placeholder="e.g., After food"
                          />
                        </td>
                        <td style={{padding: '8px', border: '1px solid #ddd'}}>
                          <input
                            type="text"
                            value={med.duration || ''}
                            onChange={(e) => {
                              const newMeds = [...editableData.medicines];
                              newMeds[index].duration = e.target.value;
                              setEditableData({...editableData, medicines: newMeds});
                            }}
                            style={{width: '100%', padding: '5px', border: '1px solid #ccc'}}
                            placeholder="e.g., 7 days"
                          />
                        </td>
                        <td style={{padding: '8px', border: '1px solid #ddd', textAlign: 'center'}}>
                          <button
                            onClick={() => {
                              const newMeds = editableData.medicines.filter((_, i) => i !== index);
                              setEditableData({...editableData, medicines: newMeds});
                            }}
                            style={{backgroundColor: '#f44336', color: 'white', padding: '5px 10px', border: 'none', borderRadius: '3px', cursor: 'pointer'}}
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
              </table>
            </div>
            ) : (
              <p style={{color: '#999', fontStyle: 'italic'}}>No medicines detected</p>
            )}
            <button
              onClick={() => {
                const newMed = {name: '', dosage: '', timing: '', duration: '', raw: ''};
                const currentMeds = editableData?.medicines || [];
                setEditableData({...editableData, medicines: [...currentMeds, newMed]});
              }}
              style={{marginTop: '10px', backgroundColor: '#4CAF50', color: 'white', padding: '8px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer'}}
            >
              ➕ Add Medicine
            </button>
          </div>

          {/* DOCTOR INFO - ALWAYS SHOW */}
          <div className="section">
            <h3>👨‍⚕️ Doctor Details</h3>
            <textarea
              value={editableData?.doctor ? editableData.doctor.join('\n') : ''}
                onChange={(e) => setEditableData({
                  ...editableData,
                  doctor: e.target.value.split('\n').filter(line => line.trim())
                })}
                rows={3}
              style={{width: '100%', padding: '10px', fontFamily: 'monospace'}}
              placeholder="Doctor information lines..."
            />
          </div>

          {/* FOLLOW UP - ALWAYS SHOW */}
          <div className="section">
            <h3>📅 Follow Up</h3>
            <textarea
              value={editableData?.followUp ? editableData.followUp.join('\n') : ''}
                onChange={(e) => setEditableData({
                  ...editableData,
                  followUp: e.target.value.split('\n').filter(line => line.trim())
                })}
                rows={2}
              style={{width: '100%', padding: '10px', fontFamily: 'monospace'}}
              placeholder="Follow-up instructions..."
            />
          </div>

          {/* ADVICE - ALWAYS SHOW */}
          <div className="section">
            <h3>📝 Advice & Instructions</h3>
            <textarea
              value={editableData?.advice ? editableData.advice.join('\n') : ''}
              onChange={(e) => setEditableData({
                ...editableData,
                advice: e.target.value.split('\n').filter(line => line.trim())
              })}
              rows={4}
              style={{width: '100%', padding: '10px'}}
              placeholder="Advice and instructions..."
            />
          </div>

          {/* UNCLASSIFIED TEXT - ALWAYS SHOW (CRITICAL) */}
          <div className="section" style={{backgroundColor: '#fff9e6', border: '2px dashed #FF9800', padding: '15px'}}>
            <h3>📝 Review & Unclassified Text</h3>
            <p style={{color: '#666', fontSize: '14px', marginBottom: '10px'}}>
              ⬇️ Lines that couldn't be automatically classified. Review and move to correct sections above.
            </p>
            <textarea
              value={editableData?.unclassified ? editableData.unclassified.join('\n') : ''}
                onChange={(e) => setEditableData({
                  ...editableData,
                  unclassified: e.target.value.split('\n').filter(line => line.trim())
                })}
              rows={8}
              style={{width: '100%', padding: '10px', fontFamily: 'monospace', backgroundColor: '#fffbf0'}}
              placeholder="All unclassified OCR text appears here..."
            />
          </div>

          <br />
          <div style={{backgroundColor: '#e8f5e9', padding: '15px', borderRadius: '8px', marginTop: '20px'}}>
            <p style={{margin: 0, color: '#2e7d32'}}>
              ✅ <strong>All sections are editable above.</strong> Review and correct as needed.
            </p>
          </div>

          {/* VERIFY BUTTON */}
          <div style={{textAlign: 'center', marginTop: '30px'}}>
            <button 
              onClick={() => setShowVerified(true)}
              style={{
                backgroundColor: '#4CAF50',
                color: 'white',
                padding: '15px 40px',
                fontSize: '18px',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}
            >
              ✅ Verify & View Final Report
            </button>
          </div>
        </>
      )}

      {/* VERIFIED VIEW */}
      {structured && showVerified && (
        <>
          <div style={{backgroundColor: '#e8f5e9', padding: '20px', borderRadius: '10px', marginBottom: '20px'}}>
            <h2 style={{color: '#2e7d32', textAlign: 'center', marginTop: 0}}>✅ VERIFIED PRESCRIPTION REPORT</h2>
          </div>

          <div className="stats">
            <p>📊 <strong>Analysis:</strong> {structured.stats?.totalLines} lines, {structured.stats?.medicinesFound} medicines detected
            {ocrConfidence && <span style={{marginLeft: '20px'}}>🎯 <strong>OCR Confidence:</strong> {ocrConfidence}%</span>}
            {editableData?.unclassified?.length > 0 && (
              <span style={{marginLeft: '20px', color: '#FF6F00'}}>⚠️ <strong>{editableData.unclassified.length} unclassified lines</strong></span>
            )}
            </p>
          </div>

          {/* PATIENT INFO */}
          {editableData?.patientInfo && editableData.patientInfo.length > 0 && (
            <div className="section">
              <h3>👤 Patient Information</h3>
              <ul>
                {editableData.patientInfo.map((info, idx) => (
                  <li key={idx}>{info}</li>
                ))}
              </ul>
            </div>
          )}

          {/* MEDICINES */}
          {editableData?.medicines && editableData.medicines.length > 0 && (
            <div className="section">
              <h3>💊 Medicines Prescribed</h3>
              {editableData.medicines.map((med, idx) => (
                <div key={idx} style={{backgroundColor: '#f5f5f5', padding: '15px', marginBottom: '15px', borderRadius: '8px', borderLeft: '4px solid #2196F3'}}>
                  <p style={{margin: '5px 0'}}><strong>Medicine {idx + 1}:</strong> {med.name || 'Not specified'}</p>
                  {med.dosage && <p style={{margin: '5px 0'}}><strong>Dosage:</strong> {med.dosage}</p>}
                  {med.timing && <p style={{margin: '5px 0'}}><strong>Timing:</strong> {med.timing}</p>}
                  {med.duration && <p style={{margin: '5px 0'}}><strong>Duration:</strong> {med.duration}</p>}
                </div>
              ))}
            </div>
          )}

          {/* ADVICE */}
          {editableData?.advice && editableData.advice.length > 0 && (
            <div className="section">
              <h3>📋 Medical Advice</h3>
              <ul>
                {editableData.advice.map((adv, idx) => (
                  <li key={idx}>{adv}</li>
                ))}
              </ul>
            </div>
          )}

          {/* FOLLOW UP */}
          {editableData?.followUp && editableData.followUp.length > 0 && (
            <div className="section">
              <h3>📅 Follow-up Instructions</h3>
              <ul>
                {editableData.followUp.map((fu, idx) => (
                  <li key={idx}>{fu}</li>
                ))}
              </ul>
            </div>
          )}

          {/* DOCTOR INFO */}
          {editableData?.doctor && editableData.doctor.length > 0 && (
            <div className="section">
              <h3>👨‍⚕️ Doctor Information</h3>
              <ul>
                {editableData.doctor.map((doc, idx) => (
                  <li key={idx}>{doc}</li>
                ))}
              </ul>
            </div>
          )}

          {/* UNCLASSIFIED */}
          {editableData?.unclassified && editableData.unclassified.length > 0 && (
            <div className="section" style={{backgroundColor: '#fff9e6', border: '2px dashed #FF9800'}}>
              <h3>📝 Unclassified / Review Notes</h3>
              <ul>
                {editableData.unclassified.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {/* DISCLAIMER */}
          <div style={{backgroundColor: '#fff3e0', padding: '15px', borderRadius: '8px', marginTop: '20px', borderLeft: '4px solid #FF9800'}}>
            <p style={{margin: 0, fontSize: '14px', color: '#e65100'}}>
              ⚠️ <strong>Disclaimer:</strong> This is an AI-assisted OCR output. Please verify all information with the original prescription before use.
            </p>
          </div>

          {/* ACTION BUTTONS */}
          <div style={{display: 'flex', gap: '15px', justifyContent: 'center', marginTop: '30px'}}>
            <button 
              onClick={() => setShowVerified(false)}
              style={{
                backgroundColor: '#2196F3',
                color: 'white',
                padding: '12px 30px',
                fontSize: '16px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ✏️ Edit Again
            </button>
            <button 
              onClick={() => window.print()}
              style={{
                backgroundColor: '#FF9800',
                color: 'white',
                padding: '12px 30px',
                fontSize: '16px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              🖨️ Print / Save as PDF
            </button>
            <button 
              onClick={() => {
                setSelectedFile(null);
                setRawText('');
                setStructured(null);
                setEditableData(null);
                setShowVerified(false);
              }}
              style={{
                backgroundColor: '#4CAF50',
                color: 'white',
                padding: '12px 30px',
                fontSize: '16px',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              📄 New Prescription
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
