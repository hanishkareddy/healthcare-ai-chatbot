/**
 * Healthcare Chatbot - Profile Management
 * Handles user health profile, medical history, and settings
 */

const token = localStorage.getItem('token');

// Check authentication
if (!token) {
    console.error('No authentication token found');
    window.location.href = '/signin';
}

console.log('Profile page initialized');

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('Profile page loaded');
    loadProfile();
    setupFormHandlers();
    setupNavigation();
});

/**
 * Load user profile from backend
 */
async function loadProfile() {
    try {
        const response = await fetch('/api/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                console.log('No profile found, creating new profile');
                return; // New user, no profile yet
            }
            throw new Error('Failed to load profile');
        }

        const profile = await response.json();
        console.log('Loaded profile:', profile);
        populateProfile(profile);

    } catch (error) {
        console.error('Error loading profile:', error);
        showNotification('Failed to load profile', 'error');
    }
}

/**
 * Populate form fields with profile data
 */
function populateProfile(profile) {
    // Basic Info
    if (profile.basic_info) {
        const basicInfo = profile.basic_info;
        document.getElementById('full_name').value = basicInfo.full_name || '';
        document.getElementById('dob').value = basicInfo.date_of_birth || '';
        document.getElementById('gender').value = basicInfo.gender || '';
        document.getElementById('phone').value = basicInfo.phone || '';
        document.getElementById('address').value = basicInfo.address || '';
        document.getElementById('emergency_contact').value = basicInfo.emergency_contact || '';
    }

    // Medical History
    if (profile.medical_history) {
        const medHistory = profile.medical_history;
        document.getElementById('conditions').value = medHistory.chronic_conditions?.join(', ') || '';
        document.getElementById('surgeries').value = medHistory.past_surgeries?.join(', ') || '';
        document.getElementById('family_history').value = medHistory.family_history?.join(', ') || '';
    }

    // Medications
    if (profile.medications) {
        document.getElementById('current_medications').value = profile.medications.current?.join(', ') || '';
    }

    // Allergies
    if (profile.allergies) {
        document.getElementById('drug_allergies').value = profile.allergies.drug_allergies || '';
        document.getElementById('food_allergies').value = profile.allergies.food_allergies || '';
        document.getElementById('environmental_allergies').value = profile.allergies.environmental || '';
    }

    // Lifestyle
    if (profile.lifestyle) {
        const lifestyle = profile.lifestyle;
        document.getElementById('smoking').value = lifestyle.smoking || 'never';
        document.getElementById('alcohol').value = lifestyle.alcohol || 'never';
        document.getElementById('exercise').value = lifestyle.exercise || 'none';
        document.getElementById('diet').value = lifestyle.diet || 'balanced';
    }
}

/**
 * Setup form submit handlers
 */
function setupFormHandlers() {
    // Basic Info Form
    const basicInfoForm = document.getElementById('basic-info-form');
    if (basicInfoForm) {
        basicInfoForm.addEventListener('submit', saveBasicInfo);
    }

    // Medical History Form
    const medicalHistoryForm = document.getElementById('medical-history-form');
    if (medicalHistoryForm) {
        medicalHistoryForm.addEventListener('submit', saveMedicalHistory);
    }

    // Medications Form
    const medicationsForm = document.getElementById('medications-form');
    if (medicationsForm) {
        medicationsForm.addEventListener('submit', saveMedications);
    }

    // Allergies Form
    const allergiesForm = document.getElementById('allergies-form');
    if (allergiesForm) {
        allergiesForm.addEventListener('submit', saveAllergies);
    }

    // Lifestyle Form
    const lifestyleForm = document.getElementById('lifestyle-form');
    if (lifestyleForm) {
        lifestyleForm.addEventListener('submit', saveLifestyle);
    }
}

/**
 * Save Basic Info
 */
async function saveBasicInfo(e) {
    e.preventDefault();

    const formData = {
        full_name: document.getElementById('full_name').value,
        date_of_birth: document.getElementById('dob').value,
        gender: document.getElementById('gender').value,
        phone: document.getElementById('phone').value,
        address: document.getElementById('address')?.value || '',
        emergency_contact: document.getElementById('emergency_contact')?.value || ''
    };

    console.log('Saving basic info:', formData);

    try {
        const response = await fetch('/api/profile/basic-info', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Failed to save basic info');
        }

        console.log('Basic info saved:', data);
        showNotification('✅ Basic info saved successfully!', 'success');

    } catch (error) {
        console.error('Error saving basic info:', error);
        showNotification(`❌ Failed to save: ${error.message}`, 'error');
    }
}

/**
 * Save Medical History
 */
async function saveMedicalHistory(e) {
    e.preventDefault();

    const conditions = document.getElementById('conditions').value
        .split(',')
        .map(c => c.trim())
        .filter(c => c);

    const surgeries = document.getElementById('surgeries').value
        .split(',')
        .map(s => s.trim())
        .filter(s => s);

    const familyHistory = document.getElementById('family_history').value
        .split(',')
        .map(f => f.trim())
        .filter(f => f);

    const formData = {
        chronic_conditions: conditions,
        past_surgeries: surgeries,
        family_history: familyHistory
    };

    console.log('Saving medical history:', formData);

    try {
        const response = await fetch('/api/profile/medical-history', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Failed to save medical history');
        }

        console.log('Medical history saved:', data);
        showNotification('✅ Medical history saved successfully!', 'success');

    } catch (error) {
        console.error('Error saving medical history:', error);
        showNotification(`❌ Failed to save: ${error.message}`, 'error');
    }
}

/**
 * Save Medications
 */
async function saveMedications(e) {
    e.preventDefault();

    const medications = document.getElementById('current_medications').value
        .split(',')
        .map(m => m.trim())
        .filter(m => m);

    const formData = {
        current: medications
    };

    console.log('Saving medications:', formData);

    try {
        const response = await fetch('/api/profile/medications', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Failed to save medications');
        }

        console.log('Medications saved:', data);
        showNotification('✅ Medications saved successfully!', 'success');

    } catch (error) {
        console.error('Error saving medications:', error);
        showNotification(`❌ Failed to save: ${error.message}`, 'error');
    }
}

/**
 * Save Allergies
 */
async function saveAllergies(e) {
    e.preventDefault();

    const formData = {
        drug_allergies: document.getElementById('drug_allergies').value || '',
        food_allergies: document.getElementById('food_allergies').value || '',
        environmental: document.getElementById('environmental_allergies').value || ''
    };

    console.log('Saving allergies:', formData);

    try {
        const response = await fetch('/api/profile/allergies', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Failed to save allergies');
        }

        console.log('Allergies saved:', data);
        showNotification('✅ Allergies saved successfully!', 'success');

    } catch (error) {
        console.error('Error saving allergies:', error);
        showNotification(`❌ Failed to save: ${error.message}`, 'error');
    }
}

/**
 * Save Lifestyle
 */
async function saveLifestyle(e) {
    e.preventDefault();

    const formData = {
        smoking: document.getElementById('smoking').value,
        alcohol: document.getElementById('alcohol').value,
        exercise: document.getElementById('exercise').value,
        diet: document.getElementById('diet').value
    };

    console.log('Saving lifestyle:', formData);

    try {
        const response = await fetch('/api/profile/lifestyle', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Failed to save lifestyle');
        }

        console.log('Lifestyle saved:', data);
        showNotification('✅ Lifestyle information saved successfully!', 'success');

    } catch (error) {
        console.error('Error saving lifestyle:', error);
        showNotification(`❌ Failed to save: ${error.message}`, 'error');
    }
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    // Auto-remove after 3 seconds
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

/**
 * Setup navigation
 */
function setupNavigation() {
    // Back to chat button
    const backToChatBtn = document.getElementById('back-to-chat');
    if (backToChatBtn) {
        backToChatBtn.addEventListener('click', () => {
            window.location.href = '/chat';
        });
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                localStorage.removeItem('token');
                window.location.href = '/signin';
            }
        });
    }
}

// Export for debugging
window.profileDebug = {
    loadProfile,
    token: () => token?.substring(0, 20) + '...'
};

console.log('Profile.js loaded successfully. Debug: window.profileDebug');