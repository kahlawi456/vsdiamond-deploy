// Email Server - Backend Express server for email sending using Nodemailer
// Runs on port 3001 and handles 2FA email delivery via SMTP
const express = require('express');
const cors = require('cors');
const { send2FACodeViaNodemailer, sendEmailVerification } = require('./nodemailerService');

const app = express();
const PORT = process.env.PORT || 3001;
const admin = require('firebase-admin');
const serviceAccount = require('./vsdiamond-database-firebase-adminsdk-fbsvc-b73c1ccc76.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Middleware
app.use(cors());
app.use(express.json());

// Send email verification endpoint
app.post('/api/send-email-verification', async (req, res) => {
  try {
    const { email, verificationUrl, userName, clinicName } = req.body;

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    if (!verificationUrl) {
      return res.status(400).json({ success: false, message: 'Verification URL is required' });
    }

    const result = await sendEmailVerification(
      email,
      verificationUrl,
      userName || 'User',
      email,
      clinicName || 'VSDiamond Dental Clinic'
    );

    if (result.success) {
      res.json({ 
        success: true, 
        message: 'Verification email sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: result.message || 'Failed to send verification email. Please try again.' 
      });
    }

  } catch (error) {
    console.error('Error sending email verification:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send verification email. Please try again.' 
    });
  }
});

// Send 2FA code endpoint
app.post('/api/send-2fa-email', async (req, res) => {
  try {
    const { email, code, userName, clinicName } = req.body;

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    const result = await send2FACodeViaNodemailer(
      email,
      code,
      userName || 'User',
      clinicName || 'VSDiamond Dental Clinic'
    );

    if (result.success) {
      res.json({ 
        success: true, 
        message: 'Code sent to email',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: result.message || 'Failed to send email. Please try again.' 
      });
    }

  } catch (error) {
    console.error('Error sending 2FA email:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send email. Please try again.' 
    });
  }
});


// Resend verification email for pending email change
app.post('/api/resend-verification', async (req, res) => {
  try {
    const { email, userId } = req.body;

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email format' });
    }

    if (!userId) {
      return res.status(400).json({ success: false, message: 'User ID is required' });
    }

    // Get user data from Firestore
    const db = admin.firestore();
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const userData = userDoc.data();
    const userName = `${userData.firstName} ${userData.lastName}`;

    // Check if this is a pending email change (mobile-only user adding email)
    const isPendingEmail = userData.pendingEmailChange === email;
    
    if (isPendingEmail) {
      // This is a pending email - Firebase Auth still has mobile dummy email
      // We need to generate a special verification link
      const authEmail = userData.authEmail; // Mobile dummy email
      
      // Get current Firebase Auth user to verify they exist
      const authUser = await admin.auth().getUser(userId);
      
      // Generate action link for email verification
      // This will work even though the email in Firebase Auth is different
      const verificationLink = await admin.auth().generateEmailVerificationLink(authEmail);
      
      const result = await sendEmailVerification(
        email, // Send to pending email
        verificationLink,
        userName,
        email,
        'VSDiamond Dental Clinic'
      );

      if (result.success) {
        res.json({ 
          success: true, 
          message: 'Verification email sent successfully',
          messageId: result.messageId
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: result.message || 'Failed to send verification email.' 
        });
      }
      return;
    }

    // Regular case - email is already in Firebase Auth
    const verificationLink = await admin.auth().generateEmailVerificationLink(email);

    const result = await sendEmailVerification(
      email,
      verificationLink,
      userName,
      email,
      'VSDiamond Dental Clinic'
    );

    if (result.success) {
      res.json({ 
        success: true, 
        message: 'Verification email resent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: result.message || 'Failed to resend verification email.' 
      });
    }

  } catch (error) {
    console.error('Error resending verification email:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to resend verification email. Please try again.' 
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Email server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`📧 Email server running on port ${PORT}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
});

app.delete('/api/delete-user/:uid', async (req, res) => {
  try {
    const { uid } = req.params;

    await admin.auth().deleteUser(uid);

    res.json({ 
      success: true, 
      message: 'User deleted from authentication successfully' 
    });

  } catch (error) {
    console.error('Error deleting user from authentication:', error);

    if (error.code === 'auth/user-not-found') {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found in authentication system' 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete user from authentication' 
    });
  }
});