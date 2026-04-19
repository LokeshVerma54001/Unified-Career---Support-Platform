import express from 'express'
const router = express.Router()

// In-memory ticket storage (use MongoDB in production)
const tickets = []

// Escalate ticket to admin/mentor
router.post('/escalate', async (req, res) => {
  try {
    console.log('[Support] Ticket escalation request received')
    
    const { question, aiResponse, userEmail, category } = req.body
    
    if (!question) {
      return res.status(400).json({ 
        error: 'Question is required' 
      })
    }
    
    // Create ticket
    const ticket = {
      id: `TICKET-${Date.now()}`,
      question,
      aiResponse: aiResponse || '',
      userEmail: userEmail || 'anonymous',
      category: category || 'general',
      status: 'pending',
      priority: 'medium',
      createdAt: new Date().toISOString(),
      assignedTo: null,
      responses: []
    }
    
    // Store ticket
    tickets.push(ticket)
    
    console.log('[Support] Ticket created:', ticket.id)
    
    // TODO: Send email notification to admin/mentor
    // await sendEmailToMentor(ticket)
    
    res.json({
      success: true,
      message: 'Ticket escalated successfully. A mentor will respond within 24 hours.',
      ticket: {
        id: ticket.id,
        status: ticket.status,
        createdAt: ticket.createdAt
      }
    })
    
  } catch (error) {
    console.error('[Support] Escalation error:', error)
    res.status(500).json({ 
      error: error.message || 'Failed to escalate ticket' 
    })
  }
})

// Get user tickets
router.get('/tickets', async (req, res) => {
  try {
    const userEmail = req.query.email || 'anonymous'
    
    const userTickets = tickets.filter(t => t.userEmail === userEmail)
    
    res.json({
      success: true,
      tickets: userTickets
    })
    
  } catch (error) {
    console.error('[Support] Get tickets error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Get all tickets (admin only)
router.get('/admin/tickets', async (req, res) => {
  try {
    res.json({
      success: true,
      tickets: tickets,
      total: tickets.length,
      pending: tickets.filter(t => t.status === 'pending').length,
      resolved: tickets.filter(t => t.status === 'resolved').length
    })
  } catch (error) {
    console.error('[Support] Admin get tickets error:', error)
    res.status(500).json({ error: error.message })
  }
})

// Update ticket status (admin only)
router.patch('/admin/tickets/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { status, response, assignedTo } = req.body
    
    const ticket = tickets.find(t => t.id === id)
    
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' })
    }
    
    if (status) ticket.status = status
    if (assignedTo) ticket.assignedTo = assignedTo
    if (response) {
      ticket.responses.push({
        message: response,
        by: assignedTo || 'admin',
        at: new Date().toISOString()
      })
    }
    
    ticket.updatedAt = new Date().toISOString()
    
    res.json({
      success: true,
      message: 'Ticket updated',
      ticket
    })
    
  } catch (error) {
    console.error('[Support] Update ticket error:', error)
    res.status(500).json({ error: error.message })
  }
})

export default router