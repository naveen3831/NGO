import User from '../models/User.js';
import Membership from '../models/Membership.js';
import Notification from '../models/Notification.js';
import Session from '../models/Session.js';
import {
  sendApprovalEmail,
  sendRejectionEmail,
  sendEnrollmentWelcomeEmail,
} from '../utils/emailService.js';
import { broadcastAdminEvent } from '../utils/realtimeHub.js';
import { resolveCloudinaryImage } from '../utils/cloudinaryService.js';
import { emitRealtimeUpdate } from '../utils/socket.js';
import { createAdminNotification } from '../utils/adminNotify.js';

// @desc    Get all members with search, filter, and pagination
// @route   GET /api/v1/admin/members
// @access  Private (Admin)
export const getAllMembers = async (req, res, next) => {
  try {
    const { keyword, status, role, page = 1, limit = 500 } = req.query;

    const allowedRoles = ['member', 'volunteer', 'general_volunteer', 'General Volunteer'];
    const query = { role: { $in: allowedRoles } };

    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { phone: { $regex: keyword, $options: 'i' } },
        { memberId: { $regex: keyword, $options: 'i' } },
      ];
    }

    if (role && allowedRoles.includes(role)) {
      query.role = role;
    }

    const count = await User.countDocuments(query);
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    // Attach membership details for each user
    const userIds = users.map((u) => u._id);
    const memberships = await Membership.find({ user: { $in: userIds } });
    const membershipMap = {};
    memberships.forEach((m) => {
      membershipMap[m.user.toString()] = m;
    });

    const enrichedMembers = users.map((u) => ({
      ...u.toObject(),
      membership: membershipMap[u._id.toString()] || null,
    }));

    // Filter by membership status if requested
    let finalMembers = enrichedMembers;
    if (status) {
      finalMembers = enrichedMembers.filter(
        (m) => m.membership && m.membership.status.toLowerCase() === status.toLowerCase()
      );
    }

    res.json({
      members: finalMembers,
      page: Number(page),
      totalPages: Math.ceil(count / Number(limit)),
      totalMembers: count,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new member (Admin)
// @route   POST /api/v1/admin/members
// @access  Private (Admin)
export const createMemberByAdmin = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      role = 'member',
      designation,
      membershipType = 'Annual Member',
      status = 'Active',
      validTo,
      feePaid,
      paymentStatus = 'Paid',
      bloodGroup,
      avatar = '',
      address,
      password,
    } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { phone }],
    });

    if (existingUser) {
      return res.status(400).json({ message: 'User with this email or phone already exists' });
    }

    const count = await User.countDocuments();
    const memberId = `GNPP-2026-${String(count + 101).padStart(4, '0')}`;

    const resolvedAvatar =
      typeof avatar === 'string' && avatar.trim()
        ? await resolveCloudinaryImage(avatar.trim(), 'avatars')
        : '';

    const normalizedRole = role === 'volunteer' ? 'volunteer' : 'member';
    const resolvedDesignation =
      designation?.trim() ||
      (normalizedRole === 'volunteer' ? 'Community Volunteer' : 'General Member');

    const plainPassword =
      typeof password === 'string' && password.trim().length >= 6
        ? password.trim()
        : `Gnpp@${Math.floor(1000 + Math.random() * 9000)}`;

    const normalizedAccountStatus =
      status === 'Active' || status === 'Approved'
        ? 'Active'
        : status === 'Pending' || status === 'Pending Approval'
        ? 'Pending'
        : 'Inactive';

    const user = await User.create({
      memberId,
      name,
      email: email.toLowerCase(),
      phone,
      password: plainPassword,
      role: normalizedRole,
      designation: resolvedDesignation,
      accountStatus: normalizedAccountStatus,
      isActive: normalizedAccountStatus === 'Active',
      bloodGroup: bloodGroup || 'O+',
      avatar: resolvedAvatar,
      address: address || { city: 'Rajahmundry', state: 'Andhra Pradesh' },
    });

    const defaultValidUntil = new Date();
    defaultValidUntil.setFullYear(defaultValidUntil.getFullYear() + (membershipType === 'Life Member' ? 25 : 1));

    const defaultFee = membershipType === 'Life Member' ? 5000 : (membershipType === 'Volunteer Member' ? 0 : 500);

    const membership = await Membership.create({
      user: user._id,
      membershipNumber: `MEM-${memberId}`,
      membershipType,
      status: status || 'Active',
      validFrom: new Date(),
      validTo: validTo ? new Date(validTo) : defaultValidUntil,
      feePaid: feePaid !== undefined ? Number(feePaid) : defaultFee,
      paymentStatus: paymentStatus || 'Paid',
      approvedBy: req.user._id,
    });

    await Notification.create({
      title: normalizedRole === 'volunteer' ? 'Welcome to Volunteer Portal' : 'Welcome to Member Portal',
      message: `Your ${normalizedRole === 'volunteer' ? 'Volunteer' : 'Member'} account (${memberId}) has been enrolled as ${membership.membershipType}.`,
      type: 'Membership Update',
      targetAudience: 'Specific Member',
      recipient: user._id,
      sentBy: req.user._id,
    });

    const emailSent = await sendEnrollmentWelcomeEmail({
      to: user.email,
      name: user.name,
      memberId: user.memberId,
      password: plainPassword,
      role: normalizedRole,
      membershipType: membership.membershipType,
      status: membership.status,
      validTo: membership.validTo,
    });

    emitRealtimeUpdate('members', 'created', user._id);
    emitRealtimeUpdate('memberships', 'created', membership._id);
    res.status(201).json({
      ...user.toObject(),
      membership,
      emailSent,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get member by ID (Admin)
// @route   GET /api/v1/admin/members/:id
// @access  Private (Admin)
export const getMemberById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const membership = await Membership.findOne({ user: user._id });

    res.json({
      ...user.toObject(),
      membership,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update member details (Admin)
// @route   PATCH /api/v1/admin/members/:id
// @access  Private (Admin)
export const updateMemberById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const {
      name,
      email,
      phone,
      role,
      designation,
      bloodGroup,
      avatar,
      isActive,
      address,
      membershipType,
      status,
      validTo,
      feePaid,
      paymentStatus,
    } = req.body;

    if (name) user.name = name;
    if (email) user.email = email.toLowerCase();
    if (phone) user.phone = phone;
    if (role) {
      user.role =
        role === 'volunteer' || membershipType === 'Volunteer Member'
          ? 'volunteer'
          : 'member';
    }
    if (designation !== undefined) user.designation = designation;
    if (bloodGroup) user.bloodGroup = bloodGroup;
    if (avatar !== undefined) {
      user.avatar =
        typeof avatar === 'string' && avatar.trim()
          ? await resolveCloudinaryImage(avatar.trim(), 'avatars')
          : '';
    }
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (address) user.address = address;

    if (status === 'Active' || status === 'Approved') {
      user.accountStatus = 'Active';
      user.isActive = true;
    } else if (status === 'Suspended' || status === 'Rejected') {
      user.accountStatus = 'Inactive';
      user.isActive = false;
    }

    const updatedUser = await user.save();
    let membership = await Membership.findOne({ user: user._id });

    if (!membership && (membershipType || status)) {
      membership = new Membership({
        user: user._id,
        membershipNumber: `MEM-${user.memberId || user._id.toString().slice(-6).toUpperCase()}`,
        approvedBy: req.user?._id,
      });
    }

    if (membership) {
      if (membershipType) {
      membership.membershipType = membershipType;
      if (membershipType === 'Volunteer Member') {
        await User.findByIdAndUpdate(req.params.id, {
          role: 'volunteer',
          designation: 'Volunteer Member',
        });
      }
    }
      if (status) membership.status = status;
      if (validTo) membership.validTo = new Date(validTo);
      if (feePaid !== undefined) membership.feePaid = Number(feePaid);
      if (paymentStatus) membership.paymentStatus = paymentStatus;
      await membership.save();
    }

    emitRealtimeUpdate('members', 'updated', updatedUser._id);
    emitRealtimeUpdate('memberships', 'updated', membership?._id);
    res.json({
      ...updatedUser.toObject(),
      membership,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update membership status (Admin)
// @route   PATCH /api/v1/admin/members/:id/membership
// @access  Private (Admin)
export const updateMembershipStatus = async (req, res, next) => {
  try {
    const { status, membershipType, validTo, feePaid, paymentStatus, reason } = req.body;

    let membership = await Membership.findOne({ user: req.params.id });

    if (!membership) {
      // Create if doesn't exist
      membership = new Membership({
        user: req.params.id,
        membershipNumber: `MEM-${req.params.id.slice(-6).toUpperCase()}`,
        approvedBy: req.user._id,
      });
    }

    if (status) {
      membership.status = status;
      if (status === 'Active' || status === 'Approved') {
        membership.approvedBy = req.user._id;
        await User.findByIdAndUpdate(req.params.id, {
          accountStatus: 'Active',
          isActive: true,
        });
      } else if (status === 'Rejected' || status === 'Suspended') {
        if (reason) {
          membership.remarks = reason.trim();
        }
        await User.findByIdAndUpdate(req.params.id, {
          accountStatus: 'Inactive',
          isActive: false,
        });
      }
    }
    if (membershipType) {
      membership.membershipType = membershipType;
      if (membershipType === 'Volunteer Member') {
        await User.findByIdAndUpdate(membership.user, {
          role: 'volunteer',
          designation: 'Volunteer Member',
        });
      }
    }
    if (validTo) membership.validTo = new Date(validTo);
    if (feePaid !== undefined) membership.feePaid = feePaid;
    if (paymentStatus) membership.paymentStatus = paymentStatus;

    const updatedMembership = await membership.save();

    if (status) {
      const rejectionNote =
        status === 'Rejected' && reason?.trim()
          ? ` Reason: ${reason.trim()}`
          : '';
      await Notification.create({
        title: `Membership Status: ${status}`,
        message: `Your membership (${membership.membershipNumber}) status has been updated to ${status} by the administrator.${rejectionNote}`,
        type: 'Membership Update',
        targetAudience: 'Specific Member',
        recipient: membership.user,
        sentBy: req.user._id,
      });

      const targetUser = await User.findById(membership.user).lean();
      if (targetUser?.email) {
        if (status === 'Active' || status === 'Approved') {
          await sendApprovalEmail({
            to: targetUser.email,
            name: targetUser.name,
            memberId: targetUser.memberId || updatedMembership.membershipNumber,
            membershipType: updatedMembership.membershipType,
            validTo: updatedMembership.validTo,
          });
        } else if (status === 'Rejected') {
          await sendRejectionEmail({
            to: targetUser.email,
            name: targetUser.name,
            memberId: targetUser.memberId || updatedMembership.membershipNumber,
            membershipType: updatedMembership.membershipType,
            reason,
          });
        }
      }

      broadcastAdminEvent('member_updated', {
        memberId: req.params.id,
        status: updatedMembership.status,
        membershipType: updatedMembership.membershipType,
      });
    }

    emitRealtimeUpdate('members', 'updated', req.params.id);
    emitRealtimeUpdate('memberships', 'updated', updatedMembership._id);
    emitRealtimeUpdate('profile', 'updated', req.params.id);
    emitRealtimeUpdate('notifications', 'created');
    res.json(updatedMembership);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete / deactivate member (Admin)
// @route   DELETE /api/v1/admin/members/:id
// @access  Private (Admin)
export const deleteMemberById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Member not found' });
    }

    if (user.role === 'admin' && user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Administrator cannot delete their own account' });
    }

    await User.findByIdAndDelete(req.params.id);
    await Membership.findOneAndDelete({ user: req.params.id });
    await Session.deleteMany({ user: req.params.id });

    emitRealtimeUpdate('members', 'deleted', req.params.id);
    emitRealtimeUpdate('memberships', 'deleted', req.params.id);
    res.json({ message: 'Member record successfully removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all memberships with user details
// @route   GET /api/v1/admin/memberships
// @access  Private (Admin)
export const getAllMemberships = async (req, res, next) => {
  try {
    const { status, membershipType, search } = req.query;
    const query = {};

    if (status) query.status = status;
    if (membershipType) query.membershipType = membershipType;

    let memberships = await Membership.find(query)
      .populate('user', 'name email phone memberId designation bloodGroup address')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });

    if (search) {
      const s = search.toLowerCase();
      memberships = memberships.filter(
        (m) =>
          (m.user?.name && m.user.name.toLowerCase().includes(s)) ||
          (m.user?.memberId && m.user.memberId.toLowerCase().includes(s)) ||
          (m.membershipNumber && m.membershipNumber.toLowerCase().includes(s))
      );
    }

    res.json(memberships);
  } catch (error) {
    next(error);
  }
};

// @desc    Update single membership by ID
// @route   PATCH /api/v1/admin/memberships/:id
// @access  Private (Admin)
export const updateMembershipById = async (req, res, next) => {
  try {
    const membership = await Membership.findById(req.params.id);
    if (!membership) {
      return res.status(404).json({ message: 'Membership not found' });
    }

    const { status, membershipType, validTo, feePaid, paymentStatus, remarks } = req.body;

    if (status) {
      membership.status = status;
      if (status === 'Active' || status === 'Approved') {
        membership.approvedBy = req.user._id;
        await User.findByIdAndUpdate(membership.user, {
          accountStatus: 'Active',
          isActive: true,
        });
      } else if (status === 'Rejected' || status === 'Suspended') {
        await User.findByIdAndUpdate(membership.user, {
          accountStatus: 'Inactive',
          isActive: false,
        });
      }
    }
    if (membershipType) {
      membership.membershipType = membershipType;
      if (membershipType === 'Volunteer Member') {
        await User.findByIdAndUpdate(membership.user, {
          role: 'volunteer',
          designation: 'Volunteer Member',
        });
      }
    }
    if (validTo) membership.validTo = new Date(validTo);
    if (feePaid !== undefined) membership.feePaid = feePaid;
    if (paymentStatus) membership.paymentStatus = paymentStatus;
    if (remarks !== undefined) membership.remarks = remarks;

    const updated = await membership.save();
    const populated = await Membership.findById(updated._id).populate('user', 'name email phone memberId');
    emitRealtimeUpdate('memberships', 'updated', updated._id);
    emitRealtimeUpdate('members', 'updated', updated.user);
    res.json(populated);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete membership record (Admin)
// @route   DELETE /api/v1/admin/memberships/:id
// @access  Private (Admin)
export const deleteMembershipById = async (req, res, next) => {
  try {
    const membership = await Membership.findById(req.params.id);
    if (!membership) {
      return res.status(404).json({ message: 'Membership record not found' });
    }
    await Membership.findByIdAndDelete(req.params.id);
    emitRealtimeUpdate('memberships', 'deleted', req.params.id);
    res.json({ message: 'Membership record successfully removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in member's membership details
// @route   GET /api/v1/member/membership
// @access  Private (Member)
export const getMyMembership = async (req, res, next) => {
  try {
    const membership = await Membership.findOne({ user: req.user._id }).populate('user', '-password');
    if (!membership) {
      return res.status(404).json({ message: 'Membership record not found' });
    }
    res.json(membership);
  } catch (error) {
    next(error);
  }
};

// @desc    Update logged in member's profile
// @route   PATCH /api/v1/member/profile
// @access  Private (Member)
export const updateMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const { name, phone, address, bloodGroup } = req.body;

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (bloodGroup) user.bloodGroup = bloodGroup;
    if (address) user.address = { ...user.address, ...address };
    if (req.body.password && req.body.password.trim().length >= 6) {
      user.password = req.body.password.trim();
    }

    const updatedUser = await user.save();
    emitRealtimeUpdate('members', 'updated', updatedUser._id);
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};

// @desc    Member requests a membership tier upgrade (e.g., Volunteer Member)
// @route   POST /api/v1/member/membership/request-tier
// @access  Private (Member)
export const requestMembershipTier = async (req, res, next) => {
  try {
    const requestedTier = req.body.requestedTier || 'Volunteer Member';
    let membership = await Membership.findOne({ user: req.user._id });

    if (!membership) {
      membership = new Membership({
        user: req.user._id,
        membershipNumber: `MEM-${req.user.memberId || req.user._id.toString().slice(-6).toUpperCase()}`,
        membershipType: 'Annual Member',
        status: 'Active',
      });
    }

    membership.requestedTier = requestedTier;
    membership.tierRequestStatus = 'Pending';
    membership.tierRequestDate = new Date();
    await membership.save();

    emitRealtimeUpdate('memberships', 'updated', membership._id);
    emitRealtimeUpdate('members', 'updated', req.user._id);
    await createAdminNotification({
      title: `Tier Upgrade Request: ${req.user.name}`,
      message: `${req.user.name} (${req.user.memberId || req.user.email}) requested upgrade to ${requestedTier}.`,
      type: 'Tier Request',
      link: '/admin/members',
      recipient: req.user._id,
      sentBy: req.user._id,
    });
    res.json({
      message: `${requestedTier} request submitted for admin approval.`,
      membership,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin approves or rejects a member's tier/volunteer request
// @route   PATCH /api/v1/admin/members/:id/tier-request
// @access  Private (Admin)
export const reviewMembershipTierRequest = async (req, res, next) => {
  try {
    const { action = 'approve', membershipType } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Member not found' });
    }

    let membership = await Membership.findOne({ user: user._id });
    if (!membership) {
      membership = new Membership({
        user: user._id,
        membershipNumber: `MEM-${user.memberId || user._id.toString().slice(-6).toUpperCase()}`,
        approvedBy: req.user._id,
      });
    }

    const targetTier = membershipType || membership.requestedTier || 'Volunteer Member';

    if (action === 'approve') {
      membership.membershipType = targetTier;
      membership.status = 'Active';
      membership.tierRequestStatus = 'Approved';
      membership.requestedTier = null;
      membership.approvedBy = req.user._id;
      user.accountStatus = 'Active';
      user.isActive = true;
      if (targetTier === 'Volunteer Member') {
        user.role = 'volunteer';
        if (!user.designation || user.designation === 'General Member') {
          user.designation = 'Volunteer Member';
        }
      }
      await user.save();
    } else {
      membership.tierRequestStatus = 'Rejected';
      membership.requestedTier = null;
    }

    const updatedMembership = await membership.save();

    await Notification.create({
      title: action === 'approve' ? `${targetTier} Request Approved` : `${targetTier} Request Declined`,
      message:
        action === 'approve'
          ? `Your request for ${targetTier} access has been approved by the administrator.`
          : `Your request for ${targetTier} access was declined by the administrator.`,
      type: 'Membership Update',
      targetAudience: 'Specific Member',
      recipient: user._id,
      sentBy: req.user._id,
    });

    let emailSent = false;
    if (user.email) {
      if (action === 'approve') {
        emailSent = await sendApprovalEmail({
          to: user.email,
          name: user.name,
          memberId: user.memberId || updatedMembership.membershipNumber,
          membershipType: updatedMembership.membershipType,
          validTo: updatedMembership.validTo,
        });
      } else {
        emailSent = await sendRejectionEmail({
          to: user.email,
          name: user.name,
          memberId: user.memberId || updatedMembership.membershipNumber,
          membershipType: targetTier,
          reason: 'Tier upgrade request was declined by the administrator.',
        });
      }
    }

    emitRealtimeUpdate('memberships', 'updated', updatedMembership._id);
    emitRealtimeUpdate('members', 'updated', user._id);
    emitRealtimeUpdate('profile', 'updated', user._id);
    emitRealtimeUpdate('notifications', 'created');
    res.json({
      message: action === 'approve' ? `Access granted as ${updatedMembership.membershipType}` : 'Tier request declined',
      membership: updatedMembership,
      user,
      emailSent,
    });
  } catch (error) {
    next(error);
  }
};

