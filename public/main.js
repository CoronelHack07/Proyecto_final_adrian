document.addEventListener('DOMContentLoaded', () => {
    // Determine which page'
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        initLogin(loginForm);
    } else if (registerForm) {
        initRegister(registerForm);
    } else {
        initDashboard();
    }
});

// Validation State
const validators = {
    username: (val) => {
        if (!val) return 'Campo Obligatorio';
        if (!/^[a-zA-Z]{3,}/.test(val)) return 'Debe empezar con 3 letras';
        return '';
    },
    email: (val) => {
        if (!val) return 'Campo Obligatorio';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'Formato de correo inválido';
        return '';
    },
    password: (val) => {
        if (!val) return 'Campo Obligatorio';
        // Detailed check is done by checklist visualizer, this just checks blocker
        if (val.length < 8) return 'Mínimo 8 caracteres';
        return '';
    },
    confirmPassword: (val, passwordVal) => {
        if (!val) return 'Campo Obligatorio';
        if (val !== passwordVal) return 'Las contraseñas no coinciden';
        return '';
    }
};

function showError(inputId, msg) {
    const errorEl = document.getElementById(inputId + 'Error');
    const inputEl = document.getElementById(inputId);
    if (errorEl) errorEl.textContent = msg;
    if (inputEl) {
        if (msg) {
            inputEl.classList.add('input-error');
            inputEl.classList.remove('input-success');
        } else {
            inputEl.classList.remove('input-error');
            inputEl.classList.add('input-success');
        }
    }
    return !msg; // return true if valid (no msg)
}

function initRegister(form) {
    const inputs = ['username', 'email', 'password', 'confirmPassword'];
    const btn = document.getElementById('registerBtn');

    // Real-time validation
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        el.addEventListener('input', () => {
            const val = el.value;
            let msg = '';

            if (id === 'confirmPassword') {
                const passVal = document.getElementById('password').value;
                msg = validators[id](val, passVal);
            } else if (validators[id]) {
                msg = validators[id](val);
            }

            // Special case for complex password checklist
            if (id === 'password') updatePasswordChecklist(val);

            showError(id, msg);
            checkAllValid();
        });

        // Show "Required" immediately on blur if empty
        el.addEventListener('blur', () => {
            if (!el.value) showError(id, 'Campo Obligatorio');
        });
    });

    function updatePasswordChecklist(val) {
        const checklist = document.getElementById('passwordChecklist');
        if (checklist) checklist.classList.remove('hidden');

        const reqs = {
            'req-length': val.length >= 8,
            'req-upper': /[A-Z]/.test(val),
            'req-lower': /[a-z]/.test(val),
            'req-symbol': /[!@#$%^&*(),.?":{}|<>]/.test(val)
        };

        let allMet = true;
        for (const [id, met] of Object.entries(reqs)) {
            const item = document.getElementById(id);
            if (met) {
                item.classList.add('valid');
                item.classList.remove('invalid');
            } else {
                item.classList.remove('valid');
                item.classList.add('invalid');
                allMet = false;
            }
        }
        return allMet;
    }

    function checkAllValid() {
        // Simple check to toggle button state if desired, or just let submit handle it
        // user requested "valide que este correcto... antes de iniciar sesion", 
        // usually implies disabling button or preventing submit.
        // For UX, we keep button enabled but it wont submit if invalid logic runs.
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Final validate all
        let allValid = true;

        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (!showError('username', validators.username(username))) allValid = false;
        if (!showError('email', validators.email(email))) allValid = false;

        // Detailed password check
        const passCheck = updatePasswordChecklist(password);
        if (!passCheck) {
            showError('password', 'La contraseña no cumple los requisitos');
            allValid = false; // ensure format is strictly met
        }

        if (!showError('confirmPassword', validators.confirmPassword(confirmPassword, password))) allValid = false;

        if (!allValid) return;

        const errorMsg = document.getElementById('errorMsg');
        btn.disabled = true;
        btn.textContent = 'PROCESANDO...';

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });

            const data = await res.json();

            if (res.ok) {
                alert('USER_CREATED. SYSTEM_READY.');
                window.location.href = '/';
            } else {
                errorMsg.textContent = 'ERR: ' + (data.error || 'REGISTER_FAIL');
                btn.disabled = false;
                btn.textContent = 'INITIALIZE_USER';
            }
        } catch (err) {
            errorMsg.textContent = 'CRITICAL_ERR: CONNECTION_LOST';
            btn.disabled = false;
            btn.textContent = 'INITIALIZE_USER';
        }
    });
}

function initLogin(form) {
    const inputs = ['email', 'password'];
    const btn = document.getElementById('loginBtn');

    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        el.addEventListener('input', () => {
            const val = el.value;
            let msg = '';
            // Basic login validation is looser but "required" is strict
            if (!val) msg = 'Campo Obligatorio';
            else if (id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) msg = 'Formato de correo inválido';

            showError(id, msg);
        });

        el.addEventListener('blur', () => {
            if (!el.value) showError(id, 'Campo Obligatorio');
        });
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const errorMsg = document.getElementById('errorMsg');

        // Quick pre-check
        let valid = true;
        if (!email) { showError('email', 'Campo Obligatorio'); valid = false; }
        if (!password) { showError('password', 'Campo Obligatorio'); valid = false; }

        if (!valid) return;

        btn.disabled = true;
        btn.textContent = 'AUTHENTICATING...';

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (res.ok) {
                window.location.href = '/dashboard';
            } else {
                errorMsg.textContent = 'ERR: ' + (data.error || 'ACCESS_DENIED');
                btn.disabled = false;
                btn.textContent = 'EXECUTE_LOGIN';
            }
        } catch (err) {
            errorMsg.textContent = 'CRITICAL_ERR: SERVER_OFFLINE';
            btn.disabled = false;
            btn.textContent = 'EXECUTE_LOGIN';
        }
    });
}

async function initDashboard() {
    let currentUser = null;

    // Fetch user info
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
            window.location.href = '/';
            return;
        }
        currentUser = await res.json();

        document.getElementById('userEmail').textContent = currentUser.email;
        document.getElementById('userRole').textContent = currentUser.role.toUpperCase();

        // Show create section only for users
        if (currentUser.role === 'usuario') {
            document.getElementById('createSection').classList.remove('hidden');
        }

    } catch (err) {
        window.location.href = '/';
        return;
    }

    // handle logout
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
    });

    // handle create ticket
    const createForm = document.getElementById('createTicketForm');
    if (createForm) {
        createForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('ticketTitle').value;
            const description = document.getElementById('ticketDesc').value;

            try {
                const res = await fetch('/api/tickets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, description })
                });

                if (res.ok) {
                    createForm.reset();
                    loadTickets(currentUser);
                } else {
                    alert('ERR: CREATE_FAIL');
                }
            } catch (err) {
                console.error(err);
            }
        });
    }

    loadTickets(currentUser);
}

async function loadTickets(user) {
    try {
        const res = await fetch('/api/tickets');
        const tickets = await res.json();
        const container = document.getElementById('ticketsList');
        container.innerHTML = '';

        if (tickets.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted)">// NO_TICKETS_FOUND</p>';
            return;
        }

        tickets.forEach(ticket => {
            const card = document.createElement('div');
            card.className = 'ticket-card';

            let statusControl = `<span class="ticket-status status-${ticket.status}">[${ticket.status}]</span>`;

            // If support, show status dropdown
            if (user.role === 'soporte') {
                statusControl = `
                    <select onchange="updateStatus(${ticket.id}, this.value)" class="status-select">
                        <option value="abierto" ${ticket.status === 'abierto' ? 'selected' : ''}>OPEN</option>
                        <option value="proceso" ${ticket.status === 'proceso' ? 'selected' : ''}>PROCESS</option>
                        <option value="cerrado" ${ticket.status === 'cerrado' ? 'selected' : ''}>CLOSED</option>
                    </select>
                `;
            }

            // Comments logic
            let commentsHtml = '';
            if (ticket.comments && ticket.comments.length > 0) {
                commentsHtml = ticket.comments.map(c => `
                    <div class="comment">
                        <div class="comment-author">> ${c.author} :</div>
                        <div class="comment-text">${escapeHtml(c.content)}</div>
                    </div>
                `).join('');
            }

            let addCommentHtml = '';
            if (user.role === 'soporte') {
                addCommentHtml = `
                    <div class="add-comment-box" style="margin-top:0.5rem">
                         <input type="text" id="comment-${ticket.id}" placeholder="Escribe un comando/mensaje...">
                         <button onclick="addComment(${ticket.id})" class="btn-primary" style="padding:0.2rem 0.5rem">SEND</button>
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="ticket-header">
                    <span class="ticket-title">> TICKET_ID: ${ticket.id} | ${escapeHtml(ticket.title)}</span>
                    ${statusControl}
                </div>
                <div class="ticket-desc">${escapeHtml(ticket.description)}</div>
                <div class="ticket-meta" style="color:var(--primary-dim); font-size:0.75rem">
                    USER: ${ticket.user_email}
                </div>
                
                <div class="comments-section">
                    <div class="comments-list">${commentsHtml}</div>
                    ${addCommentHtml}
                </div>
            `;
            container.appendChild(card);
        });
    } catch (err) {
        console.error('Error loading tickets', err);
    }
}

window.addComment = async (ticketId) => {
    const input = document.getElementById(`comment-${ticketId}`);
    const content = input.value;
    if (!content) return;

    try {
        const res = await fetch(`/api/tickets/${ticketId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
        });

        if (res.ok) {
            // Reload to show comment
            // Optimized: could append locally, but reload is safer for sync
            const userRes = await fetch('/api/auth/me');
            const currentUser = await userRes.json();
            loadTickets(currentUser);
        }
    } catch (err) {
        console.error(err);
    }
};

// Global for inline event handler
window.updateStatus = async (id, newStatus) => {
    try {
        const res = await fetch(`/api/tickets/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });

        if (res.ok) {
            // refresh to show correct colors
            const currentUserRes = await fetch('/api/auth/me');
            const currentUser = await currentUserRes.json();
            loadTickets(currentUser);
        } else {
            alert('Error updating status');
        }
    } catch (err) {
        console.error(err);
    }
};

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
