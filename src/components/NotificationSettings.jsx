import { useState, useEffect } from 'react';
import { useNotificationContext } from '../store/NotificationContext';
import '../styles/components.css';

function NotificationSettings() {
  const { 
    notificationsEnabled, 
    permissionStatus, 
    toggleNotifications, 
    requestPermission,
    scheduledNotifications
  } = useNotificationContext();
  
  const [isExpanded, setIsExpanded] = useState(false);

  // Request permission when component mounts if not already granted
  useEffect(() => {
    if (permissionStatus === 'default') {
      // We'll wait for user interaction before requesting
    }
  }, [permissionStatus]);

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled && permissionStatus !== 'granted') {
      await requestPermission();
    } else {
      toggleNotifications(!notificationsEnabled);
    }
  };

  return (
    <div className="notification-settings">
      <div className="notification-header" onClick={() => setIsExpanded(!isExpanded)}>
        <h3>
          <span role="img" aria-label="notification">🔔</span> Medication Reminders
          <span className="toggle-icon">{isExpanded ? '▼' : '►'}</span>
        </h3>
      </div>
      
      <div className="notification-content" style={{ display: isExpanded ? 'block' : 'none', maxHeight: isExpanded ? '1000px' : '0' }}>
        <div className="notification-status">
          <div className="notification-status-indicator">
            <div className={`status-badge ${permissionStatus === 'granted' ? 'status-allowed' : permissionStatus === 'denied' ? 'status-blocked' : 'status-pending'}`}>
              {permissionStatus === 'granted' 
                ? '✅ Notifications allowed' 
                : permissionStatus === 'denied' 
                  ? '❌ Notifications blocked' 
                  : '⚠️ Permission not requested'}
            </div>
          </div>
          
          <div className="notification-toggle-container">
            <label className="toggle-switch">
              <input 
                type="checkbox" 
                checked={notificationsEnabled}
                onChange={handleToggleNotifications}
                disabled={permissionStatus === 'denied'}
              />
              <span className="toggle-slider"></span>
              <span className="toggle-label">
                {notificationsEnabled ? 'Reminders On' : 'Reminders Off'}
              </span>
            </label>
          </div>
          
          {permissionStatus === 'denied' && (
            <div className="notification-help">
              <p>Please enable notifications in your browser settings to receive medication reminders.</p>
              <p className="help-instruction">Look for the notification icon in your browser's address bar or settings menu.</p>
            </div>
          )}
        </div>
        
        {notificationsEnabled && scheduledNotifications.length > 0 && (
          <div className="scheduled-notifications">
            <h4>Your Scheduled Reminders</h4>
            <ul>
              {scheduledNotifications.map(notification => (
                <li key={notification.id}>
                  <span className="medicine-name">{notification.medicineName}</span>
                  <span className="medicine-time">{notification.time}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {notificationsEnabled && scheduledNotifications.length === 0 && (
          <div className="no-reminders-message">
            <p>No medication reminders scheduled yet.</p>
            <p className="reminder-instruction">Add medicines with times below to create reminders.</p>
          </div>
        )}
        
        <div className="notification-info">
          <h4>How Reminders Work</h4>
          <p>
            You'll receive notifications at your scheduled medication times.
            <strong> Notifications will appear even when the app is closed.</strong>
          </p>
          <p className="device-compatibility">
            Works on all devices: desktop computers, tablets, and mobile phones.
          </p>
        </div>
      </div>
    </div>
  );
}

export default NotificationSettings;