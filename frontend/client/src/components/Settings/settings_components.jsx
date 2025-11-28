import React, { useState, useEffect } from 'react';
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/AuthSocketContext";
import API from "../../api/axios";

/* ---------------------- Profile Settings ---------------------- */
export const ProfileSettings = ({ user }) => {
  const { auth, logout } = useAuth();
  const { socket } = useSocket();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    nom: '',
    prénom: '',
    username: '',
    bio: ''
  });

  // Load user data on component mount
  useEffect(() => {
    if (auth.user) {
      setFormData({
        nom: auth.user.nom || '',
        prénom: auth.user.prénom || '',
        username: auth.user.username || '',
        bio: auth.user.bio || ''
      });
    }
  }, [auth.user]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await API.patch('/users/profile', formData);
      
      if (response.data.success) {
        // Update local storage and auth context
        const updatedUser = { ...auth.user, ...response.data.user };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        setMessage({ 
          type: 'success', 
          text: 'Profil mis à jour avec succès!' 
        });
        
        // Trigger context update by reloading page or updating context
        window.location.reload(); // Simple solution, you can optimize this
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Erreur lors de la mise à jour du profil' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Profil</h2>
      
      {/* User Info Header */}
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-300">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
            {auth.user?.prénom?.charAt(0) || "U"}
          </div>
          <div>
            <h1 className="text-lg font-bold">
              {auth.user?.prénom} {auth.user?.nom}
            </h1>
            <p className="text-sm text-green-600">
              {socket?.connected ? "🟢 En ligne" : "🔌 Connexion..."}
            </p>
          </div>
        </div>
      </div>

      {/* Success/Error Message */}
      {message.text && (
        <div className={`p-3 rounded ${
          message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {message.text}
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Prénom</label>
            <input 
              type="text" 
              name="prénom"
              value={formData.prénom}
              onChange={handleChange}
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Nom</label>
            <input 
              type="text" 
              name="nom"
              value={formData.nom}
              onChange={handleChange}
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block font-medium mb-1">Nom d'utilisateur</label>
          <input 
            type="text" 
            name="username"
            value={formData.username}
            onChange={handleChange}
            placeholder="Choisissez un nom d'utilisateur"
            className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block font-medium mb-1">Bio</label>
          <textarea 
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            placeholder="Parlez un peu de vous..."
            maxLength="150"
            className="w-full p-2 border rounded focus:outline-none focus:border-blue-500 h-24 resize-none"
          />
          <p className="text-xs text-gray-500 text-right mt-1">
            {formData.bio.length}/150 caractères
          </p>
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:bg-blue-300"
        >
          {loading ? 'Mise à jour...' : 'Mettre à jour le profil'}
        </button>
      </form>
    </div>
  );
};

/* ---------------------- Account Settings ---------------------- */
export const AccountSettings = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    // Validation
    if (formData.newPassword !== formData.confirmPassword) {
      setMessage({ type: 'error', text: 'Les nouveaux mots de passe ne correspondent pas' });
      setLoading(false);
      return;
    }

    if (formData.newPassword.length < 6) {
      setMessage({ type: 'error', text: 'Le mot de passe doit contenir au moins 6 caractères' });
      setLoading(false);
      return;
    }

    try {
      const response = await API.patch('/users/password', formData);
      
      if (response.data.success) {
        setMessage({ 
          type: 'success', 
          text: 'Mot de passe mis à jour avec succès!' 
        });
        setFormData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
      }
    } catch (error) {
      console.error('Error updating password:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Erreur lors de la mise à jour du mot de passe' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Compte</h2>
      <p>Gérez votre adresse email et mot de passe.</p>

      {/* Success/Error Message */}
      {message.text && (
        <div className={`p-3 rounded ${
          message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-medium mb-1">Mot de passe actuel</label>
          <input 
            type="password" 
            name="currentPassword"
            value={formData.currentPassword}
            onChange={handleChange}
            placeholder="••••••••"
            required
            className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block font-medium mb-1">Nouveau mot de passe</label>
          <input 
            type="password" 
            name="newPassword"
            value={formData.newPassword}
            onChange={handleChange}
            placeholder="••••••••"
            required
            className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block font-medium mb-1">Confirmer le nouveau mot de passe</label>
          <input 
            type="password" 
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="••••••••"
            required
            className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
          />
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:bg-blue-300"
        >
          {loading ? 'Mise à jour...' : 'Modifier le mot de passe'}
        </button>
      </form>
    </div>
  );
};
/* ---------------------- Email Change Settings ---------------------- */
export const EmailChangeSettings = () => {
  const { auth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [step, setStep] = useState(1); // 1: initiate, 2: verify
  const [formData, setFormData] = useState({
    newEmail: '',
    currentPassword: '',
    verificationCode: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleInitiateEmailChange = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await API.post('/users/email/change', {
        newEmail: formData.newEmail,
        currentPassword: formData.currentPassword
      });
      
      if (response.data.success) {
        setStep(2);
        setMessage({ 
          type: 'success', 
          text: 'Code de vérification envoyé à votre nouvelle adresse email' 
        });
      }
    } catch (error) {
      console.error('Error initiating email change:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Erreur lors de la demande de changement d\'email' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailChange = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await API.post('/users/email/verify', {
        code: formData.verificationCode
      });
      
      if (response.data.success) {
        setMessage({ 
          type: 'success', 
          text: 'Adresse email modifiée avec succès!' 
        });
        
        // Update local user data
        const updatedUser = { ...auth.user, email: response.data.user.email };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Reset form
        setFormData({
          newEmail: '',
          currentPassword: '',
          verificationCode: ''
        });
        setStep(1);
        
        // Reload to reflect changes
        setTimeout(() => window.location.reload(), 2000);
      }
    } catch (error) {
      console.error('Error verifying email change:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Erreur lors de la vérification' 
      });
    } finally {
      setLoading(false);
    }
  };

  const cancelEmailChange = () => {
    setStep(1);
    setFormData({
      newEmail: '',
      currentPassword: '',
      verificationCode: ''
    });
    setMessage({ type: '', text: '' });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Changement d'email</h2>
      <p className="text-gray-600">
        Mettez à jour votre adresse email. Un code de vérification sera envoyé à votre nouvelle adresse.
      </p>

      {/* Current Email */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <p className="text-sm text-gray-600">Email actuel</p>
        <p className="font-medium">{auth.user?.email}</p>
      </div>

      {/* Success/Error Message */}
      {message.text && (
        <div className={`p-3 rounded ${
          message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {message.text}
        </div>
      )}

      {/* Step 1: Initiate Email Change */}
      {step === 1 && (
        <form onSubmit={handleInitiateEmailChange} className="space-y-4">
          <div>
            <label className="block font-medium mb-1">Nouvel email</label>
            <input 
              type="email" 
              name="newEmail"
              value={formData.newEmail}
              onChange={handleChange}
              placeholder="nouveau@exemple.com"
              required
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Mot de passe actuel</label>
            <input 
              type="password" 
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleChange}
              placeholder="••••••••"
              required
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
            />
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:bg-blue-300"
          >
            {loading ? 'Envoi du code...' : 'Changer l\'email'}
          </button>
        </form>
      )}

      {/* Step 2: Verify Email Change */}
      {step === 2 && (
        <form onSubmit={handleVerifyEmailChange} className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-700">
              Un code de vérification a été envoyé à <strong>{formData.newEmail}</strong>
            </p>
          </div>

          <div>
            <label className="block font-medium mb-1">Code de vérification</label>
            <input 
              type="text" 
              name="verificationCode"
              value={formData.verificationCode}
              onChange={handleChange}
              placeholder="Entrez le code à 6 chiffres"
              required
              maxLength="6"
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex space-x-2">
            <button 
              type="button"
              onClick={cancelEmailChange}
              disabled={loading}
              className="flex-1 bg-gray-300 text-gray-700 py-2 rounded hover:bg-gray-400 disabled:bg-gray-200"
            >
              Annuler
            </button>
            <button 
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:bg-blue-300"
            >
              {loading ? 'Vérification...' : 'Vérifier'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};







/* ---------------------- Security Settings ---------------------- */
export const SecuritySettings = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Sécurité</h2>
      <p>Paramètres de sécurité et connexion.</p>

      <div>
        <label className="flex items-center space-x-2">
          <input type="checkbox" />
          <span>Connexion à deux facteurs</span>
        </label>
      </div>

      <div>
        <label className="flex items-center space-x-2">
          <input type="checkbox" />
          <span>Notifications de connexion</span>
        </label>
      </div>
    </div>
  );
};

/* ---------------------- Notifications Settings ---------------------- */
export const NotificationsSettings = () => {
  const [settings, setSettings] = useState({
    notifications: true,
    messageNotifications: true,
    callNotifications: true
  });

  const handleSettingChange = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);

    try {
      await API.patch('/settings', {
        notifications: newSettings.notifications
      });
    } catch (error) {
      console.error('Error updating notification settings:', error);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Notifications</h2>
      <p>Gérez vos alertes et notifications.</p>

      <div>
        <label className="flex items-center space-x-2 justify-between p-2 hover:bg-gray-50 rounded">
          <span>Notifications activées</span>
          <input 
            type="checkbox" 
            checked={settings.notifications}
            onChange={(e) => handleSettingChange('notifications', e.target.checked)}
            className="w-4 h-4"
          />
        </label>
      </div>

      <div>
        <label className="flex items-center space-x-2 justify-between p-2 hover:bg-gray-50 rounded">
          <span>Notifications messages</span>
          <input 
            type="checkbox" 
            checked={settings.messageNotifications}
            onChange={(e) => handleSettingChange('messageNotifications', e.target.checked)}
            className="w-4 h-4"
          />
        </label>
      </div>

      <div>
        <label className="flex items-center space-x-2 justify-between p-2 hover:bg-gray-50 rounded">
          <span>Notifications appels</span>
          <input 
            type="checkbox" 
            checked={settings.callNotifications}
            onChange={(e) => handleSettingChange('callNotifications', e.target.checked)}
            className="w-4 h-4"
          />
        </label>
      </div>
    </div>
  );
};

/* ---------------------- Appearance Settings ---------------------- */
export const AppearanceSettings = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Apparence</h2>
      <p>Personnalisez l'apparence de l'application.</p>

      <div className="flex items-center space-x-2">
        <button className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400">Mode clair</button>
        <button className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600">Mode sombre</button>
      </div>
    </div>
  );
};

/* ---------------------- Privacy Settings ---------------------- */
export const PrivacySettings = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Confidentialité</h2>
      <p>Paramètres de visibilité et confidentialité.</p>

      <div>
        <label className="flex items-center space-x-2">
          <input type="checkbox" defaultChecked />
          <span>Afficher mon statut en ligne</span>
        </label>
      </div>

      <div>
        <label className="flex items-center space-x-2">
          <input type="checkbox" defaultChecked />
          <span>Autoriser les demandes d'amis</span>
        </label>
      </div>
    </div>
  );
};

/* ---------------------- Language Settings ---------------------- */
export const LanguageSettings = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [language, setLanguage] = useState('fr');

  useEffect(() => {
    // Load current language settings
    const loadSettings = async () => {
      try {
        const response = await API.get('/settings');
        if (response.data.success) {
          setLanguage(response.data.settings.language || 'fr');
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    };
    
    loadSettings();
  }, []);

  const handleLanguageChange = async (newLanguage) => {
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      const response = await API.patch('/settings/language', {
        language: newLanguage
      });
      
      if (response.data.success) {
        setLanguage(newLanguage);
        setMessage({ 
          type: 'success', 
          text: 'Langue mise à jour avec succès!' 
        });
      }
    } catch (error) {
      console.error('Error updating language:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Erreur lors de la mise à jour de la langue' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Langue</h2>
      <p>Choisissez la langue de l'application.</p>

      {/* Success/Error Message */}
      {message.text && (
        <div className={`p-3 rounded ${
          message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {message.text}
        </div>
      )}

      <select 
        value={language} 
        onChange={(e) => handleLanguageChange(e.target.value)}
        disabled={loading}
        className="w-full p-2 border rounded focus:outline-none focus:border-blue-500 disabled:bg-gray-100"
      >
        <option value="fr">Français</option>
        <option value="en">English</option>
        <option value="ar">العربية</option>
      </select>
      
      <p className="text-sm text-gray-600">
        {loading ? 'Mise à jour...' : 'La modification prendra effet au prochain rechargement.'}
      </p>
    </div>
  );
};

/* ---------------------- Help Settings ---------------------- */
export const HelpSettings = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Aide</h2>
      <p>Comment utiliser l'application et conseils de sécurité.</p>

      <ul className="list-disc pl-5 space-y-1 text-gray-600 font-nunito">
        <li>Comment envoyer un message</li>
        <li>Comment créer un groupe</li>
        <li>Mesures de sécurité recommandées</li>
        <li>FAQ et support</li>
      </ul>
    </div>
  );
};

/* ---------------------- About Settings ---------------------- */
export const AboutSettings = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">À propos</h2>
      <p>Version de l'application et informations.</p>

      <p className="text-gray-600 font-nunito">Version 1.0.0</p>
      <p className="text-gray-600 font-nunito">Développé par votre équipe</p>
    </div>
  );
};