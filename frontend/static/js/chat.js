/**
 * Chat Interface with Delete Functionality
 */

let currentSessionId = null;
const token = localStorage.getItem('token');

if (!token) {
    window.location.href = '/signin';
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('💬 Chat initialized');
    loadSessions();
    loadDocuments();
    setupEventListeners();
    displayWelcomeMessage();
});

// ========================================
// Event Listeners
// ========================================
function setupEventListeners() {
    const sendButton = document.getElementById('send-button');
    const messageInput = document.getElementById('message-input');
    const newChatButton = document.getElementById('new-chat-btn');
    const uploadPdfBtn = document.getElementById('upload-pdf-btn');
    const pdfFileInput = document.getElementById('pdf-file-input');

    if (sendButton) {
        sendButton.addEventListener('click', sendMessage);
    }

    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }

    if (newChatButton) {
        newChatButton.addEventListener('click', startNewChat);
    }

    if (uploadPdfBtn) {
        uploadPdfBtn.addEventListener('click', () => pdfFileInput?.click());
    }

    if (pdfFileInput) {
        pdfFileInput.addEventListener('change', handlePdfUpload);
    }
}

// ========================================
// Send Message
// ========================================
async function sendMessage() {
    const messageInput = document.getElementById('message-input');
    const message = messageInput.value.trim();

    if (!message) return;

    console.log('📤 Sending:', message);

    addMessageToChat(message, 'user');
    messageInput.value = '';
    showTypingIndicator();

    try {
        const response = await fetch('/api/chat/message', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                message: message,
                session_id: currentSessionId
            })
        });

        const data = await response.json();
        hideTypingIndicator();

        if (!response.ok) {
            throw new Error(data.detail || 'Failed to send message');
        }

        console.log('📥 Received response');
        addMessageToChat(data.response, 'bot');

        if (data.session_id) {
            currentSessionId = data.session_id;
            console.log('💾 Session ID:', currentSessionId);
            loadSessions();
        }

    } catch (error) {
        console.error('❌ Error:', error);
        hideTypingIndicator();
        addMessageToChat(`Error: ${error.message}`, 'bot');
    }
}

// ========================================
// Display Message
// ========================================
function addMessageToChat(message, sender) {
    const chatMessages = document.getElementById('chat-messages');

    const welcomeMessage = chatMessages.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = sender === 'user' ? '👤' : '🤖';

    const content = document.createElement('div');
    content.className = 'message-content';
    content.textContent = message;

    const timestamp = document.createElement('div');
    timestamp.className = 'timestamp';
    timestamp.textContent = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    messageDiv.appendChild(timestamp);
    chatMessages.appendChild(messageDiv);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ========================================
// Load Sessions
// ========================================
async function loadSessions() {
    try {
        const response = await fetch('/api/chat/sessions', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            console.error('Failed to load sessions');
            return;
        }

        const sessions = await response.json();
        console.log(`📚 Loaded ${sessions.length} sessions`);
        displaySessions(sessions);

    } catch (error) {
        console.error('❌ Error loading sessions:', error);
    }
}

// ========================================
// Display Sessions with Delete Button - FIXED
// ========================================
function displaySessions(sessions) {
    const sessionsList = document.getElementById('sessions-list');
    if (!sessionsList) return;

    if (!sessions || sessions.length === 0) {
        sessionsList.innerHTML = '<div class="no-sessions">No conversations yet</div>';
        return;
    }

    sessionsList.innerHTML = '';

    sessions.forEach(session => {
        const sessionDiv = document.createElement('div');
        sessionDiv.className = 'session-item';

        // ✅ CRITICAL: Get session_id from session object
        const sessionId = session.session_id;

        if (sessionId === currentSessionId) {
            sessionDiv.classList.add('active');
        }

        const title = session.title || 'New Chat';
        const date = new Date(session.updated_at || session.created_at);

        // Session content (clickable area)
        const sessionContent = document.createElement('div');
        sessionContent.className = 'session-content';
        sessionContent.innerHTML = `
            <div class="session-title">${title}</div>
            <div class="session-date">${date.toLocaleDateString()} ${date.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}</div>
        `;

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'session-delete-btn';
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.title = 'Delete conversation';

        // ✅ CRITICAL: Delete handler with correct session ID
        deleteBtn.addEventListener('click', async (e) => {
            e.stopPropagation(); // Prevent loading session

            console.log('🗑️ Delete clicked for session:', sessionId);

            if (confirm(`Delete "${title}"?`)) {
                await deleteSession(sessionId);  // ✅ Pass sessionId variable
            }
        });

        // ✅ CRITICAL: Load session handler with correct ID
        sessionContent.addEventListener('click', () => {
            console.log('📖 Loading session:', sessionId);
            loadSession(sessionId);  // ✅ Pass sessionId variable
        });

        sessionDiv.appendChild(sessionContent);
        sessionDiv.appendChild(deleteBtn);
        sessionsList.appendChild(sessionDiv);
    });

    console.log(`✅ Displayed ${sessions.length} sessions`);
}

// ========================================
// Delete Session - WITH DETAILED LOGGING
// ========================================
async function deleteSession(sessionId) {
    try {
        console.log('🗑️ deleteSession called with:', sessionId);
        console.log('🗑️ Type of sessionId:', typeof sessionId);

        if (!sessionId || sessionId === 'undefined') {
            console.error('❌ Invalid session ID:', sessionId);
            showNotification('Invalid session ID', 'error');
            return;
        }

        console.log('🗑️ Deleting session:', sessionId);

        const url = `/api/chat/session/${sessionId}`;
        console.log('🗑️ DELETE URL:', url);

        const response = await fetch(url, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        console.log('🗑️ Response status:', response.status);

        if (!response.ok) {
            const error = await response.json();
            console.error('❌ Delete failed:', error);
            throw new Error(error.detail || 'Failed to delete session');
        }

        const data = await response.json();
        console.log('✅ Session deleted:', data.message);

        // If deleted session was current, clear chat
        if (currentSessionId === sessionId) {
            console.log('🔄 Clearing current session');
            currentSessionId = null;
            const chatMessages = document.getElementById('chat-messages');
            chatMessages.innerHTML = '';
            displayWelcomeMessage();
        }

        // Reload sessions list
        console.log('🔄 Reloading sessions...');
        await loadSessions();

        // Show success message
        showNotification('Conversation deleted successfully', 'success');

    } catch (error) {
        console.error('❌ Error deleting session:', error);
        showNotification(`Failed to delete: ${error.message}`, 'error');
    }
}

// ========================================
// Load Single Session
// ========================================
// ========================================
// Load Sessions
// ========================================
async function loadSessions() {
    try {
        console.log('📚 Loading sessions...');

        const response = await fetch('/api/chat/sessions', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            console.error('Failed to load sessions:', response.status);
            return;
        }

        const sessions = await response.json();
        console.log(`📚 Loaded ${sessions.length} sessions:`, sessions);

        displaySessions(sessions);

    } catch (error) {
        console.error('❌ Error loading sessions:', error);
    }
}

// ========================================
// Display Sessions - COMPLETE WORKING VERSION
// ========================================
function displaySessions(sessions) {
    const sessionsList = document.getElementById('sessions-list');
    if (!sessionsList) {
        console.error('❌ sessions-list element not found');
        return;
    }

    if (!sessions || sessions.length === 0) {
        sessionsList.innerHTML = '<div class="no-sessions">No conversations yet</div>';
        return;
    }

    sessionsList.innerHTML = '';

    sessions.forEach((session, index) => {
        // ✅ Extract session_id early
        const sessionId = session.session_id;

        if (!sessionId) {
            console.error(`❌ Session ${index} missing session_id:`, session);
            return;
        }

        console.log(`📝 Rendering session ${index + 1}:`, sessionId);

        const sessionDiv = document.createElement('div');
        sessionDiv.className = 'session-item';
        sessionDiv.setAttribute('data-session-id', sessionId); // Store in DOM

        if (sessionId === currentSessionId) {
            sessionDiv.classList.add('active');
        }

        const title = session.title || 'New Chat';
        const date = new Date(session.updated_at || session.created_at);
        const dateStr = `${date.toLocaleDateString()} ${date.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`;

        // Session content
        const sessionContent = document.createElement('div');
        sessionContent.className = 'session-content';
        sessionContent.innerHTML = `
            <div class="session-title">${title}</div>
            <div class="session-date">${dateStr}</div>
        `;

        // Click to load session
        sessionContent.addEventListener('click', () => {
            const sid = sessionDiv.getAttribute('data-session-id');
            console.log('📖 Click - Loading session:', sid);
            loadSession(sid);
        });

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'session-delete-btn';
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.title = 'Delete conversation';

        // Delete click handler
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();

            const sid = sessionDiv.getAttribute('data-session-id');
            console.log('🗑️ Click - Delete session:', sid);

            if (confirm(`Delete "${title}"?`)) {
                deleteSession(sid);
            }
        });

        sessionDiv.appendChild(sessionContent);
        sessionDiv.appendChild(deleteBtn);
        sessionsList.appendChild(sessionDiv);
    });

    console.log(`✅ Displayed ${sessions.length} sessions`);
}

// ========================================
// Delete Session - COMPLETE WORKING VERSION
// ========================================
async function deleteSession(sessionId) {
    try {
        console.log('🗑️ deleteSession() called');
        console.log('🗑️ Session ID:', sessionId);
        console.log('🗑️ Type:', typeof sessionId);

        // Validate session ID
        if (!sessionId || sessionId === 'undefined' || sessionId === 'null') {
            console.error('❌ Invalid session ID');
            showNotification('Invalid session ID', 'error');
            return;
        }

        const url = `/api/chat/session/${sessionId}`;
        console.log('🗑️ DELETE request to:', url);

        const response = await fetch(url, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('🗑️ Response status:', response.status);

        if (!response.ok) {
            const error = await response.json();
            console.error('❌ Server error:', error);
            throw new Error(error.detail || 'Failed to delete session');
        }

        const data = await response.json();
        console.log('✅ Server response:', data);

        // Clear chat if deleting current session
        if (currentSessionId === sessionId) {
            console.log('🔄 Clearing current session from UI');
            currentSessionId = null;
            const chatMessages = document.getElementById('chat-messages');
            if (chatMessages) {
                chatMessages.innerHTML = '';
                displayWelcomeMessage();
            }
        }

        // Reload sessions list
        console.log('🔄 Reloading sessions list...');
        await loadSessions();

        showNotification('✅ Conversation deleted', 'success');

    } catch (error) {
        console.error('❌ Delete error:', error);
        showNotification(`Failed to delete: ${error.message}`, 'error');
    }
}

// ========================================
// Load Single Session
// ========================================
async function loadSession(sessionId) {
    try {
        console.log('📖 loadSession() called');
        console.log('📖 Session ID:', sessionId);

        if (!sessionId) {
            console.error('❌ No session ID provided');
            return;
        }

        const response = await fetch(`/api/chat/session/${sessionId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load session');
        }

        const session = await response.json();
        console.log(`💬 Loaded ${session.messages.length} messages`);

        currentSessionId = sessionId;

        const chatMessages = document.getElementById('chat-messages');
        chatMessages.innerHTML = '';

        session.messages.forEach(msg => {
            addMessageToChat(msg.content, msg.role === 'user' ? 'user' : 'bot');
        });

        loadSessions(); // Refresh to show active state

    } catch (error) {
        console.error('❌ Error loading session:', error);
        showNotification('Failed to load conversation', 'error');
    }
}

// ========================================
// Start New Chat
// ========================================
function startNewChat() {
    currentSessionId = null;
    const chatMessages = document.getElementById('chat-messages');
    chatMessages.innerHTML = '';
    displayWelcomeMessage();
    loadSessions();
    console.log('✨ Started new chat');
}

// ========================================
// Welcome Message
// ========================================
function displayWelcomeMessage() {
    const chatMessages = document.getElementById('chat-messages');
    if (chatMessages.children.length === 0) {
        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'welcome-message';
        welcomeDiv.innerHTML = `
            <h2>👋 Welcome to Healthcare Chatbot</h2>
            <p>Ask me anything about health and wellness!</p>
            <p>📄 Upload PDF documents for personalized answers</p>
            <p class="disclaimer">⚠️ Always consult professionals for serious concerns</p>
        `;
        chatMessages.appendChild(welcomeDiv);
    }
}

// ========================================
// Typing Indicator
// ========================================
function showTypingIndicator() {
    const chatMessages = document.getElementById('chat-messages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot-message typing-indicator';
    typingDiv.id = 'typing-indicator';
    typingDiv.innerHTML = `
        <div class="message-avatar">🤖</div>
        <div class="message-content">...</div>
    `;
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typing-indicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

// ========================================
// Notification System
// ========================================
function showNotification(message, type = 'info') {
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ========================================
// PDF Upload
// ========================================
async function handlePdfUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
        showNotification('Please upload a PDF file', 'error');
        return;
    }

    console.log('📤 Uploading PDF:', file.name);

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/api/pdf/upload', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Upload failed');
        }

        console.log('✅ PDF uploaded:', data);
        showNotification('PDF uploaded successfully!', 'success');
        loadDocuments();

    } catch (error) {
        console.error('❌ Upload error:', error);
        showNotification(`Upload failed: ${error.message}`, 'error');
    }
}

// ========================================
// Load Documents
// ========================================
async function loadDocuments() {
    try {
        const response = await fetch('/api/pdf/documents', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const documents = await response.json();
            console.log(`📄 ${documents.length} documents loaded`);
            displayDocuments(documents);
        }
    } catch (error) {
        console.error('Error loading documents:', error);
    }
}

// ========================================
// Display Documents
// ========================================
function displayDocuments(documents) {
    const documentsList = document.getElementById('documents-list');
    if (!documentsList) return;

    if (!documents || documents.length === 0) {
        documentsList.innerHTML = '<div class="no-documents">No documents uploaded yet</div>';
        return;
    }

    documentsList.innerHTML = '';

    documents.forEach(doc => {
        const docDiv = document.createElement('div');
        docDiv.className = 'document-item';

        const date = new Date(doc.uploaded_at);

        docDiv.innerHTML = `
            <div class="document-icon">📄</div>
            <div class="document-info">
                <div class="document-name">${doc.filename}</div>
                <div class="document-date">${date.toLocaleDateString()}</div>
            </div>
        `;

        documentsList.appendChild(docDiv);
    });
}

console.log('✅ Chat.js loaded - Full functionality active');