import express from 'express';
import { DB } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { calculateGroupBalances } from '../utils/debtSimplifier.js';

const router = express.Router();

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

const AVATAR_COLORS = [
  '#4F46E5', '#7C3AED', '#EC4899', '#EF4444', 
  '#F59E0B', '#10B981', '#06B6D4', '#3B82F6'
];

// Get all groups for current user
router.get('/', authenticate, (req, res) => {
  try {
    const userGroups = DB.getGroupsForUser(req.user.id);
    const result = userGroups.map(group => {
      const members = DB.getGroupMembers(group.id);
      const expenses = DB.getGroupExpenses(group.id);
      const settlements = DB.getGroupSettlements(group.id);

      const balanceData = calculateGroupBalances(members, expenses, settlements);
      const myBalance = balanceData.netBalances.find(b => b.user.id === req.user.id);

      return {
        ...group,
        memberCount: members.length,
        totalSpend: balanceData.totalGroupSpend,
        myNetBalance: myBalance ? myBalance.netBalance : 0,
        myStatus: myBalance ? myBalance.status : 'settled'
      };
    });

    res.json(result);
  } catch (err) {
    console.error('Error fetching groups:', err);
    res.status(500).json({ error: 'Failed to fetch groups.' });
  }
});

// Create a new group
router.post('/', authenticate, (req, res) => {
  try {
    const { name, description, category } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Group name is required.' });
    }

    const groupId = `grp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const invite_code = generateInviteCode();

    const newGroup = DB.createGroup({
      id: groupId,
      name,
      description,
      category: category || 'Trip',
      invite_code,
      created_by: req.user.id
    });

    DB.addActivity(groupId, req.user.id, 'CREATE_GROUP', `Created group "${name}"`);

    const members = DB.getGroupMembers(groupId);

    res.status(201).json({
      ...newGroup,
      members,
      memberCount: members.length
    });
  } catch (err) {
    console.error('Error creating group:', err);
    res.status(500).json({ error: 'Failed to create group.' });
  }
});

// Join group via invite code
router.post('/join', authenticate, (req, res) => {
  try {
    const { invite_code } = req.body;
    if (!invite_code) {
      return res.status(400).json({ error: 'Invite code is required.' });
    }

    const group = DB.findGroupByInviteCode(invite_code);
    if (!group) {
      return res.status(404).json({ error: 'Invalid invite code. Group not found.' });
    }

    const alreadyMember = DB.isUserInGroup(group.id, req.user.id);
    if (!alreadyMember) {
      DB.addMemberToGroup(group.id, req.user.id, 'member');
      DB.addActivity(group.id, req.user.id, 'JOIN_GROUP', `${req.user.name} joined the group`);
    }

    const members = DB.getGroupMembers(group.id);

    res.json({
      group,
      members,
      message: alreadyMember ? 'You are already a member of this group.' : 'Successfully joined group!'
    });
  } catch (err) {
    console.error('Error joining group:', err);
    res.status(500).json({ error: 'Failed to join group.' });
  }
});

// Add member directly by name (Direct friend addition!)
router.post('/:id/members', authenticate, (req, res) => {
  try {
    const groupId = req.params.id;
    const { name, email } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Friend name is required.' });
    }

    const group = DB.findGroupById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    if (!DB.isUserInGroup(groupId, req.user.id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const cleanName = name.trim();
    // Unique email for guest friend
    const sanitizedBase = cleanName.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cleanEmail = (email && email.trim()) 
      ? email.trim().toLowerCase() 
      : `${sanitizedBase}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}@member.local`;

    let targetUser = (email && email.trim()) ? DB.findUserByEmail(email.trim()) : null;

    if (!targetUser) {
      // Create lightweight friend user profile
      const userId = `usr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
      const avatar_color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

      targetUser = DB.createUser({
        id: userId,
        name: cleanName,
        email: cleanEmail,
        password_hash: 'guest_account_no_login',
        currency: req.user.currency || 'INR',
        avatar_color
      });
    }

    if (DB.isUserInGroup(groupId, targetUser.id)) {
      return res.status(400).json({ error: `"${targetUser.name}" is already a member of this group.` });
    }

    DB.addMemberToGroup(groupId, targetUser.id, 'member');
    DB.addActivity(groupId, req.user.id, 'ADD_MEMBER', `${req.user.name} added ${targetUser.name} to the group`);

    const members = DB.getGroupMembers(groupId);
    res.status(201).json({ members, addedMember: targetUser });
  } catch (err) {
    console.error('Error adding group member:', err);
    res.status(500).json({ error: err.message || 'Failed to add member to group.' });
  }
});

// Get single group details
router.get('/:id', authenticate, (req, res) => {
  try {
    const groupId = req.params.id;
    const group = DB.findGroupById(groupId);

    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    if (!DB.isUserInGroup(groupId, req.user.id)) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    const members = DB.getGroupMembers(groupId);
    const expenses = DB.getGroupExpenses(groupId);
    const settlements = DB.getGroupSettlements(groupId);
    const activities = DB.getGroupActivities(groupId);

    const balanceSummary = calculateGroupBalances(members, expenses, settlements);

    res.json({
      group,
      members,
      expenses,
      settlements,
      activities,
      balanceSummary
    });
  } catch (err) {
    console.error('Error fetching group detail:', err);
    res.status(500).json({ error: 'Failed to fetch group details.' });
  }
});

// Delete Group
router.delete('/:id', authenticate, (req, res) => {
  try {
    const groupId = req.params.id;
    const group = DB.findGroupById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found.' });
    }

    if (group.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Only the group creator can delete this group.' });
    }

    DB.deleteGroup(groupId);
    res.json({ message: 'Group deleted successfully.' });
  } catch (err) {
    console.error('Error deleting group:', err);
    res.status(500).json({ error: 'Failed to delete group.' });
  }
});

export default router;
