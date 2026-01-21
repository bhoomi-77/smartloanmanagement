class AuthManager {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('lms_users')) || [];
        this.currentUser = null;
        this.init();
    }

    init() {
        this.bindAuthEvents();
        this.checkAuth();
    }

    bindAuthEvents() {
        document.addEventListener('submit', (e) => {
            if (e.target.id === 'loginForm') {
                e.preventDefault();
                this.login();
            }
            if (e.target.id === 'signupForm') {
                e.preventDefault();
                this.signup();
            }
        });

        document.addEventListener('click', (e) => {
            if (e.target.id === 'showSignup') {
                e.preventDefault();
                this.showSignup();
            }
            if (e.target.id === 'showLogin') {
                e.preventDefault();
                this.showLogin();
            }
        });
    }

    showMessage(message, isError = true) {
        const msgEl = document.getElementById(isError ? 'errorMessage' : 'successMessage');
        if (msgEl) {
            msgEl.textContent = message;
            msgEl.style.display = 'block';
            setTimeout(() => msgEl.style.display = 'none', 5000);
        }
    }

    showSignup() {
        document.getElementById('authContainer').innerHTML = `
            <div class="auth-header">
                <h1>💰 LMS</h1>
                <h2>Create Account</h2>
                <p>Join Loan Management System</p>
            </div>
            <div id="errorMessage" class="error-message"></div>
            <div id="successMessage" class="success-message"></div>
            <form id="signupForm">
                <div class="form-group">
                    <label>Full Name *</label>
                    <input type="text" id="signupName" placeholder="John Doe" required>
                </div>
                <div class="form-group">
                    <label>Email or Mobile *</label>
                    <input type="text" id="signupUsername" placeholder="john@example.com or 9876543210" required>
                </div>
                <div class="form-group">
                    <label>Password *</label>
                    <input type="password" id="signupPassword" placeholder="Minimum 6 characters" minlength="6" required>
                </div>
                <div class="form-group">
                    <label>Confirm Password *</label>
                    <input type="password" id="signupConfirmPassword" placeholder="Confirm your password" required>
                </div>
                <button type="submit" class="btn btn-auth">Create Account</button>
            </form>
            <p style="margin-top: 20px;">
                Already have an account? <a href="#" id="showLogin" class="auth-switch">Login here</a>
            </p>
        `;
        this.bindAuthEvents();
    }

    showLogin() {
        location.reload();
    }

    signup() {
        const name = document.getElementById('signupName').value.trim();
        const username = document.getElementById('signupUsername').value.trim();
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('signupConfirmPassword').value;

        if (!name || !username || !password) {
            this.showMessage('Please fill all fields');
            return;
        }
        if (password.length < 6) {
            this.showMessage('Password must be at least 6 characters');
            return;
        }
        if (password !== confirmPassword) {
            this.showMessage('Passwords do not match');
            return;
        }
        if (this.users.find(u => u.username === username)) {
            this.showMessage('User already exists');
            return;
        }

        const user = { id: Date.now(), name, username, password };
        this.users.push(user);
        localStorage.setItem('lms_users', JSON.stringify(this.users));
        this.showMessage('Account created! Please login.', false);
        setTimeout(() => this.showLogin(), 1500);
    }

    login() {
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;
        const user = this.users.find(u => u.username === username && u.password === password);
        
        if (user) {
            this.currentUser = user;
            localStorage.setItem('lms_current_user', JSON.stringify(user));
            document.getElementById('mainContainer').classList.add('active');
            document.getElementById('authContainer').style.display = 'none';
            document.getElementById('userInfo').textContent = `Welcome, ${user.name}!`;
            loanManager = new LoanManagerIndia();
            loanManager.init();
        } else {
            this.showMessage('Invalid credentials');
        }
    }

    checkAuth() {
        const savedUser = localStorage.getItem('lms_current_user');
        if (savedUser) {
            try {
                this.currentUser = JSON.parse(savedUser);
                document.getElementById('mainContainer').classList.add('active');
                document.getElementById('authContainer').style.display = 'none';
                document.getElementById('userInfo').textContent = `Welcome, ${this.currentUser.name}!`;
                loanManager = new LoanManagerIndia();
                loanManager.init();
            } catch(e) {
                localStorage.removeItem('lms_current_user');
            }
        }
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('lms_current_user');
        document.getElementById('mainContainer').classList.remove('active');
        document.getElementById('authContainer').style.display = 'flex';
        location.reload();
    }
}

class LoanManagerIndia {
    constructor() {
        this.loans = JSON.parse(localStorage.getItem('loans_india')) || [];
    }

    init() {
        this.bindEvents();
        this.setDefaultDate();
        this.renderAll();
        this.updateDashboard();
    }

    bindEvents() {
        // Tab switching
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const targetTab = e.currentTarget.dataset.tab;
                this.switchTab(targetTab);
            });
        });

        // Loan form
        const loanForm = document.getElementById('loanForm');
        if (loanForm) {
            loanForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.createLoan();
            });
        }

        // Action buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('mark-paid')) {
                const loanId = parseInt(e.target.dataset.loanId);
                this.markPayment(loanId);
            }
            if (e.target.classList.contains('delete-loan')) {
                const loanId = parseInt(e.target.dataset.loanId);
                this.deleteLoan(loanId);
            }
        });

        // Logout
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                authManager.logout();
            });
        }
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        const startDate = document.getElementById('startDate');
        if (startDate) startDate.value = today;
    }

    formatINR(amount) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    switchTab(activeTab) {
        document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        document.querySelector(`[data-tab="${activeTab}"]`).classList.add('active');
        document.getElementById(activeTab).classList.add('active');
        
        if (activeTab === 'loans') this.renderLoans();
        if (activeTab === 'customers') this.renderCustomers();
        if (activeTab === 'dashboard') this.updateDashboard();
    }

    calculateEMI() {
        const principal = parseFloat(document.getElementById('loanAmount').value);
        const annualRate = parseFloat(document.getElementById('interestRate').value) / 100;
        const months = parseInt(document.getElementById('loanTerm').value);
        
        const monthlyRate = annualRate / 12;
        const emi = principal * (monthlyRate * Math.pow(1 + monthlyRate, months)) / 
                   (Math.pow(1 + monthlyRate, months) - 1);
        return Math.round(emi);
    }

    createLoan() {
        const loan = {
            id: Date.now(),
            customerName: document.getElementById('customerName').value,
            customerPhone: document.getElementById('customerPhone').value,
            customerEmail: document.getElementById('customerEmail').value,
            amount: parseFloat(document.getElementById('loanAmount').value),
            interestRate: parseFloat(document.getElementById('interestRate').value),
            termMonths: parseInt(document.getElementById('loanTerm').value),
            startDate: document.getElementById('startDate').value,
            emi: this.calculateEMI(),
            payments: [],
            balance: 0,
            status: 'pending'
        };
        loan.balance = loan.amount;
        this.loans.unshift(loan);
        this.saveLoans();
        this.renderAll();
        this.updateDashboard();
        this.resetForm();
        alert('Loan created successfully!');
    }

    markPayment(loanId) {
        const loan = this.loans.find(l => l.id === loanId);
        if (loan) {
            const paymentAmount = prompt(`Enter payment amount (₹):\nEMI: ${this.formatINR(loan.emi)}`, loan.emi);
            if (paymentAmount && parseFloat(paymentAmount) > 0) {
                const amount = Math.min(parseFloat(paymentAmount), loan.balance);
                loan.payments.push({
                    date: new Date().toISOString().split('T')[0],
                    amount: amount
                });
                loan.balance -= amount;
                if (loan.balance <= 0) {
                    loan.status = 'paid';
                    loan.balance = 0;
                }
                this.saveLoans();
                this.renderAll();
                this.updateDashboard();
            }
        }
    }

    deleteLoan(loanId) {
        if (confirm('Are you sure you want to delete this loan?')) {
            this.loans = this.loans.filter(l => l.id !== loanId);
            this.saveLoans();
            this.renderAll();
            this.updateDashboard();
        }
    }

    getStatusClass(status) {
        switch(status) {
            case 'paid': return 'status-paid';
            case 'pending': return 'status-pending';
            case 'overdue': return 'status-overdue';
            default: return '';
        }
    }

    getStatusText(loan) {
        const today = new Date();
        const dueDate = new Date(loan.startDate);
        dueDate.setMonth(dueDate.getMonth() + loan.termMonths);
        if (today > dueDate && loan.status !== 'paid') {
            return 'overdue';
        }
        return loan.status;
    }

    renderLoans() {
        const tbody = document.querySelector('#loansTable tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        this.loans.forEach(loan => {
            const status = this.getStatusText(loan);
            const dueDate = new Date(loan.startDate);
            dueDate.setMonth(dueDate.getMonth() + loan.termMonths);
            const row = `
                <tr>
                    <td>#${loan.id.toString().slice(-6)}</td>
                    <td>${loan.customerName}<br><small>${loan.customerPhone}</small></td>
                    <td>${this.formatINR(loan.amount)}</td>
                    <td>${this.formatINR(loan.emi)}</td>
                    <td>${dueDate.toLocaleDateString('en-IN')}</td>
                    <td><span class="${this.getStatusClass(status)}">${status.toUpperCase()}</span></td>
                    <td>${this.formatINR(loan.balance)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn btn-small mark-paid" data-loan-id="${loan.id}">Pay</button>
                            <button class="btn btn-small btn-danger delete-loan" data-loan-id="${loan.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }

    renderCustomers() {
        const customers = {};
        this.loans.forEach(loan => {
            const key = loan.customerPhone || loan.customerEmail || loan.customerName;
            if (!customers[key]) {
                customers[key] = {
                    name: loan.customerName,
                    phone: loan.customerPhone,
                    email: loan.customerEmail,
                    loans: 0,
                    totalOwed: 0
                };
            }
            customers[key].loans++;
            customers[key].totalOwed += loan.balance;
        });
        const tbody = document.querySelector('#customersTable tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        Object.values(customers).forEach(customer => {
            const row = `
                <tr>
                    <td>${customer.name}</td>
                    <td>${customer.phone || 'N/A'}</td>
                    <td>${customer.email || 'N/A'}</td>
                    <td>${customer.loans}</td>
                    <td>${this.formatINR(customer.totalOwed)}</td>
                    <td><div class="action-buttons"><button class="btn btn-small">View Loans</button></div></td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }

    updateDashboard() {
        const totalLoans = this.loans.reduce((sum, loan) => sum + loan.amount, 0);
        const totalCustomers = new Set(this.loans.map(l => l.customerPhone || l.customerEmail)).size;
        const pendingPayments = this.loans.filter(l => l.status !== 'paid').reduce((sum, loan) => sum + loan.balance, 0);
        const overdueLoans = this.loans.filter(l => this.getStatusText(l) === 'overdue').length;

        document.getElementById('totalLoans').textContent = this.formatINR(totalLoans);
        document.getElementById('totalCustomers').textContent = totalCustomers;
        document.getElementById('pendingPayments').textContent = this.formatINR(pendingPayments);
        document.getElementById('overdueLoans').textContent = overdueLoans;
        this.renderRecentActivity();
    }

    renderRecentActivity() {
        const tbody = document.querySelector('#recentActivity tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        const recentLoans = this.loans.slice(0, 5);
        recentLoans.forEach(loan => {
            const status = this.getStatusText(loan);
            const row = `
                <tr>
                    <td>${new Date(loan.startDate).toLocaleDateString('en-IN')}</td>
                    <td>${loan.customerName}</td>
                    <td>${this.formatINR(loan.amount)}</td>
                    <td><span class="${this.getStatusClass(status)}">${status.toUpperCase()}</span></td>
                    <td><button class="btn btn-small" onclick="document.querySelector('[data-tab=\\"loans\\"]').click()">View</button></td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }

    resetForm() {
        const form = document.getElementById('loanForm');
        if (form) form.reset();
        this.setDefaultDate();
        document.getElementById('interestRate').value = '12';
        document.getElementById('loanTerm').value = '12';
    }

    saveLoans() {
        localStorage.setItem('loans_india', JSON.stringify(this.loans));
    }

    renderAll() {
        this.renderLoans();
        this.renderCustomers();
    }
}

// Global instances
let authManager = new AuthManager();
let loanManager;