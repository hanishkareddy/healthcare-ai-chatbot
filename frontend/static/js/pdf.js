const token = localStorage.getItem('token');

// Upload PDF
async function uploadPDF(file) {
    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/api/pdf/upload', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`  // ✅ FIXED (no Content-Type for FormData)
            },
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Upload failed');
        }

        const data = await response.json();
        alert('PDF uploaded successfully!');
        loadDocuments(); // Reload document list

    } catch (error) {
        console.error('Error uploading PDF:', error);
        alert(`Upload failed: ${error.message}`);
    }
}

// Load documents
async function loadDocuments() {
    try {
        const response = await fetch('/api/pdf/documents', {
            headers: {
                'Authorization': `Bearer ${token}`  // ✅ FIXED
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const documents = await response.json();
        displayDocuments(documents);

    } catch (error) {
        console.error('Error loading documents:', error);
    }
}