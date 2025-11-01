import React from 'react'
import { useState, useEffect } from 'react'
import { useAppContext } from '../store/AppContext'
import MedicineCard from '../components/MedicineCard'
import NotificationSettings from '../components/NotificationSettings'
import TimeSelector from '../components/TimeSelector'
import { useToast } from '../components/Toast'
import '../styles/dashboard.css'
import '../styles/full-width-override.css'

const Dashboard = () => {
  const { medicines, addMedicine, removeMedicine, updateMedicineDetails } = useAppContext();
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [selectedTimes, setSelectedTimes] = useState([]);
  const { showToast } = useToast();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!name.trim()) {
      return;
    }

    if (!selectedTimes || selectedTimes.length === 0) {
      showToast('Please add at least one reminder time', 'error');
      return;
    }
    
    // Format times for storage
    const timesText = selectedTimes.map(time => {
      const [hours, minutes] = time.split(':');
      const hour = parseInt(hours, 10);
      const minute = parseInt(minutes, 10);
      const period = hour >= 12 ? 'PM' : 'AM';
      const displayHour = hour % 12 || 12;
      return `${displayHour}:${minute.toString().padStart(2, '0')} ${period}`;
    }).join(', ');
    
    try {
      const result = await addMedicine({ name, dose, timesText, reminderTimes: selectedTimes });
      
      // Clear form
      setName('');
      setDose('');
      setSelectedTimes([]);
      showToast('Medicine added with reminders', 'success');
    } catch (error) {
      console.error('Error adding medicine:', error);
      showToast('Failed to add medicine', 'error');
    }
  };
  
  const handleMedicineUpdate = (updatedMedicine) => {
    // This would need to be implemented in AppContext
    // For now, we'll just log it
    console.log('Medicine updated:', updatedMedicine);
  };
  
  const handleFetchInfo = async (medicineId, medicineInfo) => {
    // Update the medicine with the fetched details
    updateMedicineDetails(medicineId, medicineInfo);
  };
  
  return (
    <div className="content full-width-container">
      <div className="dashboard">
        <h1>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0ZM4.5 7.5a.5.5 0 0 1 0-1h7a.5.5 0 0 1 0 1h-7ZM8 5a.5.5 0 0 1-.5-.5v-2a.5.5 0 0 1 1 0v2A.5.5 0 0 1 8 5Zm0 8a.5.5 0 0 1-.5-.5v-2a.5.5 0 0 1 1 0v2a.5.5 0 0 1-.5.5Z"/>
          </svg>
          Dashboard
          <button onClick={() => {
            const medicinesData = medicines.map(med => {
              return `Medicine: ${med.name}\nDose: ${med.dose}\nTimes: ${med.times.join(', ')}\n\n`;
            }).join('');
            
            const dataBlob = new Blob([`CuraLens Medicines List\n\n${medicinesData}`], { type: 'text/plain' });
            const url = URL.createObjectURL(dataBlob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = 'curalens-medicines.txt';
            document.body.appendChild(link);
            link.click();
            
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }} className="download-button">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
              <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
            </svg>
            Download Medicines List
          </button>
        </h1>
        
        <NotificationSettings />
        
        <div className="dashboard-layout">
          {/* Section A: Add Medicine Form */}
          <div className="add-medicine-form">
            <h2>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/>
              </svg>
              Add Medicine
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="medicine-name">Medicine Name</label>
                <input
                  id="medicine-name"
                  type="text"
                  placeholder="Enter medicine name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  aria-label="Medicine name"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="medicine-dose">Dose</label>
                <input
                  id="medicine-dose"
                  type="text"
                  placeholder="Enter dose (e.g., 10mg)"
                  value={dose}
                  onChange={(e) => setDose(e.target.value)}
                  required
                  aria-label="Medicine dose"
                />
              </div>
              
              <div className="reminder-times">
                <h3>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71V3.5z"/>
                    <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0z"/>
                  </svg>
                  Reminder Times
                </h3>
                <TimeSelector 
                  selectedTimes={selectedTimes}
                  onChange={setSelectedTimes}
                />
              </div>
              
              <button 
                type="submit" 
                disabled={!name.trim() || !dose.trim() || selectedTimes.length === 0}
                aria-label="Add medicine"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/>
                </svg>
                Add Medicine
              </button>
            </form>
          </div>
          
          {/* Section B: Medicines List */}
          <div className="medicine-list">
            <h2>
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 16 16">
                <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z"/>
                <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/>
              </svg>
              Your Medicines
            </h2>
            
            {medicines.length === 0 ? (
              <div className="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M8.5 5.5a.5.5 0 0 0-1 0v1.5H6a.5.5 0 0 0 0 1h1.5V9.5a.5.5 0 0 0 1 0V8H10a.5.5 0 0 0 0-1H8.5V5.5z"/>
                  <path d="M3 0h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-1h1v1a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v1H1V2a2 2 0 0 1 2-2z"/>
                  <path d="M1 5v-.5a.5.5 0 0 1 1 0V5h.5a.5.5 0 0 1 0 1h-2a.5.5 0 0 1 0-1H1zm0 3v-.5a.5.5 0 0 1 1 0V8h.5a.5.5 0 0 1 0 1h-2a.5.5 0 0 1 0-1H1zm0 3v-.5a.5.5 0 0 1 1 0v.5h.5a.5.5 0 0 1 0 1h-2a.5.5 0 0 1 0-1H1z"/>
                </svg>
                <p>No medicines added yet. Add your first medicine or scan a prescription.</p>
              </div>
            ) : (
              <div className="medicine-cards">
                {medicines.map((medicine) => (
                  <div key={medicine.id} className="medicine-card">
                    <div className="medicine-card-content">
                      <MedicineCard
                        medicine={medicine}
                        onUpdate={handleMedicineUpdate}
                        onFetchInfo={handleFetchInfo}
                      />
                      <div className="actions">
                        <button 
                          className="delete" 
                          onClick={() => removeMedicine(medicine.id)}
                          aria-label={`Remove ${medicine.name}`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                            <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/>
                            <path fillRule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/>
                          </svg>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard