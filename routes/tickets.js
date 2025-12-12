const express = require('express');
const router = express.Router();
const db = require('../db');

// Middleware to check auth
const isAuthenticated = (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    next();
};

// GET tickets with user info
router.get('/', isAuthenticated, (req, res) => {
    const { role, userId } = req.session;

    let query = `
        SELECT t.*, u.email as user_email, u.username as user_name 
        FROM tickets t 
        JOIN users u ON t.userId = u.id
    `;
    let params = [];

    if (role === 'usuario') {
        query += ' WHERE t.userId = ?';
        params.push(userId);
    }

    // Support sees all tickets

    db.all(query, params, (err, tickets) => {
        if (err) return res.status(500).json({ error: 'Database error' });

        // Fetch comments for these tickets
        // For simplicity in this "mini" system, we'll just fetch all comments and map them in JS
        // or do N+1 (bad but simple) or a JOIN. 
        // Let's do a separate query for comments to be cleaner.

        db.all(`
            SELECT c.*, u.username as author 
            FROM comments c 
            JOIN users u ON c.userId = u.id 
            ORDER BY c.createdAt ASC
        `, [], (err, comments) => {
            if (err) return res.status(500).json({ error: 'Database error fetching comments' });

            // Attach comments to tickets
            const ticketsWithComments = tickets.map(t => {
                return {
                    ...t,
                    comments: comments.filter(c => c.ticketId === t.id)
                };
            });

            res.json(ticketsWithComments);
        });
    });
});

// CREATE ticket
router.post('/', isAuthenticated, (req, res) => {
    const { title, description } = req.body;
    const { userId, role } = req.session;

    if (role !== 'usuario') {
        return res.status(403).json({ error: 'Only users can create tickets' });
    }

    if (!title || !description) {
        return res.status(400).json({ error: 'Title and description required' });
    }

    const stmt = db.prepare('INSERT INTO tickets (title, description, userId, status) VALUES (?, ?, ?, ?)');
    stmt.run(title, description, userId, 'abierto', function (err) {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json({ id: this.lastID, title, description, status: 'abierto', comments: [] });
    });
    stmt.finalize();
});

// UPDATE ticket status
router.put('/:id', isAuthenticated, (req, res) => {
    const { status } = req.body;
    const { role } = req.session;
    const ticketId = req.params.id;

    if (role !== 'soporte') {
        return res.status(403).json({ error: 'Only support can update tickets' });
    }

    const validStatuses = ['abierto', 'proceso', 'cerrado'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }

    const stmt = db.prepare('UPDATE tickets SET status = ? WHERE id = ?');
    stmt.run(status, ticketId, function (err) {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (this.changes === 0) return res.status(404).json({ error: 'Ticket not found' });
        res.json({ message: 'Ticket updated', status });
    });
    stmt.finalize();
});

// ADD COMMENT
router.post('/:id/comments', isAuthenticated, (req, res) => {
    const { content } = req.body;
    const { userId, role } = req.session;
    const ticketId = req.params.id;

    if (role !== 'soporte') {
        return res.status(403).json({ error: 'Only support can comment' });
    }

    if (!content) {
        return res.status(400).json({ error: 'Content required' });
    }

    const stmt = db.prepare('INSERT INTO comments (ticketId, userId, content) VALUES (?, ?, ?)');
    stmt.run(ticketId, userId, content, function (err) {
        if (err) return res.status(500).json({ error: 'Database error' });

        // Fetch username to return
        db.get('SELECT username FROM users WHERE id = ?', [userId], (err, row) => {
            res.json({
                id: this.lastID,
                ticketId,
                content,
                author: row ? row.username : 'Unknown',
                createdAt: new Date().toISOString()
            });
        });
    });
    stmt.finalize();
});

module.exports = router;
