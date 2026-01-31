/**
 * Healthcare Chatbot - Authentication
 * Handles user signup and signin
 */

console.log('Auth.js loaded');

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('Auth page loaded');
    setupAuthHandlers();
});

/**
 * Setup authentication form handlers
 */
function setupAuthHandlers() {
    // Signup form
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        console.log('Signup form found');
        signupForm.addEventListener('submit', handleSignup);
    }

    // Signin form
    const signinForm = document.getElementById('signin-form');
    if (signinForm) {
        console.log('Signin form found');
        signinForm.addEventListener('submit', handleSignin);
    }

    // Toggle password visibility
    setupPasswordToggle();
}

/**
 * Handle user signup
 */
async function handleSignup(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm_password')?.value;

    // Validation
    if (!username || !email || !password) {
        showError('Please fill in all fields');
        return;
    }

    if (confirmPassword && password !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }

    if (password.length < 8) {
        showError('Password must be at least 8 characters long');
        return;
    }

    console.log('Signing up user:', email);

    // Disable submit button
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing up...';

    try {
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            console.log('Signup successful:', data);
            showSuccess('Signup successful! Redirecting to signin...');

            // Redirect to signin page after 1 second
            setTimeout(() => {
                window.location.href = '/signin';
            }, 1000);
        } else {
            console.error('Signup failed:', data);
            showError(data.detail || 'Signup failed. Please try again.');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Sign Up';
        }
    } catch (error) {
        console.error('Signup error:', error);
        showError('Network error. Please check your connection and try again.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign Up';
    }
}

/**
 * Handle user signin
 */
async function handleSignin(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validation
    if (!email || !password) {
        showError('Please enter email and password');
        return;
    }

    console.log('Signing in user:', email);

    // Disable submit button
    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
        const response = await fetch('/api/auth/signin', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            console.log('Signin successful');

            // Save token to localStorage
            localStorage.setItem('token', data.access_token);
            console.log('Token saved:', data.access_token.substring(0, 20) + '...');

            showSuccess('Signin successful! Redirecting...');

            // Redirect to chat page
            setTimeout(() => {
                window.location.href = '/chat';
            }, 500);
        } else {
            console.error('Signin failed:', data);
            showError(data.detail || 'Invalid email or password');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Sign In';
        }
    } catch (error) {
        console.error('Signin error:', error);
        showError('Network error. Please check your connection and try again.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
    }
}

/**
 * Setup password visibility toggle
 */
function setupPasswordToggle() {
    const toggleButtons = document.querySelectorAll('.toggle-password');

    toggleButtons.forEach(button => {
        button.addEventListener('click', () => {
            const input = button.previousElementSibling;
            if (input && input.type === 'password') {
                input.type = 'text';
                button.textContent = '🙈';
            } else if (input) {
                input.type = 'password';
                button.textContent = '👁️';
            }
        });
    });
}

/**
 * Show error message
 */
function showError(message) {
    removeMessages();

    const errorDiv = document.createElement('div');
    errorDiv.className = 'alert alert-error';
    errorDiv.textContent = '❌ ' + message;

    const form = document.querySelector('form');
    form.insertBefore(errorDiv, form.firstChild);

    // Auto-remove after 5 seconds
    setTimeout(() => errorDiv.remove(), 5000);
}

/**
 * Show success message
 */
function showSuccess(message) {
    removeMessages();

    const successDiv = document.createElement('div');
    successDiv.className = 'alert alert-success';
    successDiv.textContent = '✅ ' + message;

    const form = document.querySelector('form');
    form.insertBefore(successDiv, form.firstChild);
}

/**
 * Remove existing messages
 */
function removeMessages() {
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => alert.remove());
}

// Export for debugging
window.authDebug = {
    handleSignup,
    handleSignin
};

console.log('Auth.js loaded successfully. Debug: window.authDebug');