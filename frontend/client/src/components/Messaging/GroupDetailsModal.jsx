import { useState, useEffect } from "react";
import API from "../../api/axios";
import { 
  FaTimes, FaUserPlus, FaUserMinus, FaTrash, FaEdit, 
  FaCamera, FaSave, FaSignOutAlt, FaCrown, FaUsers,
  FaCheck, FaExclamationTriangle
} from "react-icons/fa";

export default function GroupDetailsModal({ group, onClose, auth, socket, onGroupUpdated }) {
  const [activeTab, setActiveTab] = useState("members");
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newGroupName, setNewGroupName] = useState(group?.groupName || "");
  const [isEditingName, setIsEditingName] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  // ✅ FONCTION ROBUSTE PIDENTIFIER L'ADMIN
  const getAdminId = () => {
    if (!group || !group.createdBy) {
      console.warn("❌ Groupe ou createdBy manquant");
      return null;
    }
    
    console.log("🔍 Debug createdBy:", {
      createdBy: group.createdBy,
      type: typeof group.createdBy,
      isObject: typeof group.createdBy === 'object',
      hasId: group.createdBy?._id ? 'OUI' : 'NON'
    });
    
    // Cas 1: createdBy est un objet avec _id
    if (typeof group.createdBy === 'object' && group.createdBy._id) {
      return group.createdBy._id.toString();
    }
    
    // Cas 2: createdBy est un string (ID direct)
    if (typeof group.createdBy === 'string') {
      return group.createdBy;
    }
    
    // Cas 3: createdBy a un id (format alternatif)
    if (group.createdBy.id) {
      return group.createdBy.id.toString();
    }
    
    console.warn("⚠️ Format createdBy non reconnu:", group.createdBy);
    return null;
  };

  // ✅ FONCTION POUR SAVOIR SI L'UTILISATEUR ACTUEL EST ADMIN
  const isUserAdmin = () => {
    const adminId = getAdminId();
    const currentUserId = auth?.user?._id?.toString();
    
    console.log("👑 Vérification admin:", {
      adminId,
      currentUserId,
      isAdmin: adminId === currentUserId
    });
    
    return adminId === currentUserId;
  };

  // ✅ FONCTION POUR TROUVER L'ADMIN PARMI LES PARTICIPANTS
  const findAdminInParticipants = () => {
    const adminId = getAdminId();
    if (!adminId || !group.participants) return null;
    
    return group.participants.find(p => {
      const participantId = p._id?.toString();
      return participantId === adminId;
    });
  };

  const adminUser = findAdminInParticipants();
  const isAdmin = isUserAdmin();
  const currentUserId = auth?.user?._id?.toString();

  useEffect(() => {
    if (group) {
      console.log("🔍 DONNÉES DU GROUPE COMPLÈTES:", {
        groupe: group,
        createdBy: group.createdBy,
        adminId: getAdminId(),
        isAdmin: isUserAdmin(),
        adminUser: findAdminInParticipants(),
        currentUser: currentUserId
      });
      setNewGroupName(group.groupName || "");
    }
  }, [group]);

  // ✅ FONCTION POUR AJOUTER DES MEMBRES
  const handleAddMembers = async () => {
    if (selectedMembers.length === 0) {
      alert("Veuillez sélectionner au moins un membre");
      return;
    }

    try {
      setActionLoading('add-members');
      const response = await API.post(`/groups/${group._id}/members`, {
        participantIds: selectedMembers,
      });

      if (response.data.success) {
        setShowAddMembers(false);
        setSelectedMembers([]);
        if (onGroupUpdated) onGroupUpdated(response.data.group);
        alert("✅ Membres ajoutés avec succès !");
      }
    } catch (error) {
      console.error("❌ Erreur ajout membres:", error);
      alert(error.response?.data?.message || "Erreur lors de l'ajout des membres");
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FONCTION POUR RETIRER UN MEMBRE
  const handleRemoveMember = async (memberId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir retirer ce membre du groupe ?")) return;

    try {
      setActionLoading(`remove-${memberId}`);
      const response = await API.delete(`/groups/${group._id}/members`, {
        data: { participantIds: [memberId] }
      });

      if (response.data.success) {
        if (onGroupUpdated) onGroupUpdated(response.data.group);
        alert("✅ Membre retiré du groupe !");
      }
    } catch (error) {
      console.error("❌ Erreur suppression membre:", error);
      alert(error.response?.data?.message || "Erreur lors du retrait du membre");
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FONCTION POUR QUITTER LE GROUPE
  const handleLeaveGroup = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir quitter ce groupe ?")) return;

    try {
      setActionLoading('leave-group');
      const response = await API.post(`/groups/${group._id}/leave`);

      if (response.data.success) {
        if (onGroupUpdated) onGroupUpdated(null);
        alert("✅ Vous avez quitté le groupe !");
        onClose();
      }
    } catch (error) {
      console.error("❌ Erreur quitter groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la sortie du groupe");
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FONCTION POUR METTRE À JOUR LE NOM
  const handleUpdateGroupName = async () => {
    if (!newGroupName.trim() || newGroupName === group.groupName) {
      setIsEditingName(false);
      return;
    }

    try {
      setActionLoading('update-name');
      const response = await API.patch(`/groups/${group._id}`, {
        groupName: newGroupName.trim()
      });

      if (response.data.success) {
        setIsEditingName(false);
        if (onGroupUpdated) onGroupUpdated(response.data.group);
        alert("✅ Nom du groupe mis à jour !");
      }
    } catch (error) {
      console.error("❌ Erreur mise à jour nom:", error);
      alert(error.response?.data?.message || "Erreur lors de la mise à jour du nom");
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FONCTION POUR SUPPRIMER LE GROUPE
  const handleDeleteGroup = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer définitivement ce groupe ? Cette action est irréversible.")) return;

    try {
      setActionLoading('delete-group');
      const response = await API.delete(`/groups/${group._id}`);

      if (response.data.success) {
        if (onGroupUpdated) onGroupUpdated({ _id: group._id, deleted: true });
        alert("✅ Groupe supprimé avec succès !");
        onClose();
      }
    } catch (error) {
      console.error("❌ Erreur suppression groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la suppression du groupe");
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FONCTION POUR CHANGER LA PHOTO
  const handlePhotoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Veuillez sélectionner une image valide (JPEG, PNG, etc.)");
      return;
    }

    try {
      setUploadingPhoto(true);
      const formData = new FormData();
      formData.append("picture", file);

      const response = await API.post(`/groups/${group._id}/picture`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data.success) {
        if (onGroupUpdated) onGroupUpdated(response.data.group);
        alert("✅ Photo du groupe mise à jour !");
      }
    } catch (error) {
      console.error("❌ Erreur upload photo:", error);
      alert(error.response?.data?.message || "Erreur lors du changement de photo");
    } finally {
      setUploadingPhoto(false);
      event.target.value = "";
    }
  };

  // ✅ FONCTION POUR TRANSFÉRER L'ADMINISTRATION
  const handleTransferAdmin = async (memberId) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir transférer les droits d'administration à cet utilisateur ? Vous perdrez vos droits d'admin.`)) return;
    
    try {
      setActionLoading(`transfer-${memberId}`);
      const response = await API.patch(`/groups/${group._id}/admin`, {
        newAdminId: memberId
      });

      if (response.data.success) {
        if (onGroupUpdated) onGroupUpdated(response.data.group);
        alert("✅ Administrateur transféré avec succès !");
      }
    } catch (error) {
      console.error("❌ Erreur transfert admin:", error);
      alert(error.response?.data?.message || "Erreur lors du transfert des droits admin");
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ FONCTION POUR CHARGER LES CONTACTS DISPONIBLES
  const fetchContacts = async () => {
    try {
      const res = await API.get("/contacts");
      const availableContacts = (res.data.contacts || []).filter(
        contact => 
          contact.status === "accepted" &&
          !group.participants?.some(p => p._id === contact.contactId._id)
      );
      setContacts(availableContacts);
    } catch (err) {
      console.error("❌ Erreur chargement contacts:", err);
      alert("Erreur lors du chargement des contacts");
    }
  };

  const toggleMemberSelection = (memberId) => {
    setSelectedMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  if (!group) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-96">
          <h2 className="text-xl font-bold text-red-600 mb-4">Erreur</h2>
          <p>Aucune donnée de groupe disponible</p>
          <button onClick={onClose} className="mt-4 bg-blue-500 text-white px-4 py-2 rounded">
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-96 max-w-full mx-4 max-h-[85vh] overflow-y-auto shadow-2xl">
        
        {/* EN-TÊTE AVEC STATUT ADMIN */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Détails du groupe</h2>
            <div className="flex items-center gap-2 mt-1">
              {isAdmin && (
                <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                  <FaCrown size={10} />
                  Vous êtes administrateur
                </span>
              )}
              {adminUser && !isAdmin && (
                <span className="text-xs text-gray-500">
                  Admin: {adminUser.prénom} {adminUser.nom}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-gray-500 hover:text-gray-700 disabled:opacity-50 text-xl p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <FaTimes />
          </button>
        </div>

        {/* PHOTO ET NOM DU GROUPE */}
        <div className="text-center mb-6">
          <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 mx-auto mb-4 overflow-hidden border-4 border-white shadow-lg group">
            {group.groupPic ? (
              <img 
                src={group.groupPic} 
                alt={group.groupName} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-gray-600">
                {group.groupName?.charAt(0) || "G"}
              </div>
            )}
            
            {isAdmin && (
              <label className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  disabled={uploadingPhoto || loading}
                />
                {uploadingPhoto ? (
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                ) : (
                  <div className="text-center">
                    <FaCamera className="text-white text-2xl mx-auto mb-1" />
                    <span className="text-white text-xs">Changer</span>
                  </div>
                )}
              </label>
            )}
          </div>
          
          {/* NOM ÉDITABLE */}
          <div className="flex items-center gap-2 justify-center mb-2">
            {isEditingName ? (
              <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-blue-300">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="text-xl font-bold text-center border-b border-blue-500 focus:border-blue-500 focus:outline-none px-2 py-1 bg-transparent"
                  placeholder="Nom du groupe"
                  disabled={actionLoading === 'update-name'}
                  autoFocus
                  maxLength={50}
                />
                <button
                  onClick={handleUpdateGroupName}
                  disabled={actionLoading === 'update-name' || !newGroupName.trim()}
                  className="text-green-500 hover:text-green-700 disabled:opacity-50 p-1 transition-colors"
                >
                  {actionLoading === 'update-name' ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-500"></div>
                  ) : (
                    <FaCheck size={16} />
                  )}
                </button>
                <button
                  onClick={() => {
                    setIsEditingName(false);
                    setNewGroupName(group.groupName || "");
                  }}
                  className="text-red-500 hover:text-red-700 p-1 transition-colors"
                >
                  <FaTimes size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-xl text-gray-800">{group.groupName}</h3>
                {isAdmin && (
                  <button
                    onClick={() => setIsEditingName(true)}
                    disabled={loading}
                    className="text-gray-500 hover:text-gray-700 p-1 disabled:opacity-50 transition-colors bg-gray-100 hover:bg-gray-200 rounded-lg"
                  >
                    <FaEdit size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
          
          <p className="text-sm text-gray-500 flex items-center justify-center gap-1">
            <FaUsers size={12} />
            {group.participants?.length || 0} membre{group.participants?.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* ONGLETS */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex">
            <button
              className={`flex-1 px-4 py-3 font-medium text-sm text-center transition-colors ${
                activeTab === "members"
                  ? "border-b-2 border-blue-500 text-blue-600 bg-blue-50"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
              onClick={() => setActiveTab("members")}
            >
              👥 Membres
            </button>
            <button
              className={`flex-1 px-4 py-3 font-medium text-sm text-center transition-colors ${
                activeTab === "settings"
                  ? "border-b-2 border-blue-500 text-blue-600 bg-blue-50"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}
              onClick={() => setActiveTab("settings")}
            >
              ⚙️ Paramètres
            </button>
          </nav>
        </div>

        {/* CONTENU ONGLET MEMBRES */}
        {activeTab === "members" && (
          <div className="space-y-4">
            {/* BOUTON AJOUTER DES MEMBRES */}
            {isAdmin && (
              <button
                onClick={() => {
                  setShowAddMembers(true);
                  fetchContacts();
                }}
                disabled={loading}
                className="w-full bg-blue-500 text-white py-3 rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-3 font-medium shadow-md"
              >
                <FaUserPlus size={18} />
                <span>Ajouter des membres</span>
              </button>
            )}

            {/* LISTE DES MEMBRES AVEC PRÉCISION ADMIN */}
            <div className="space-y-3 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-3 bg-gray-50">
              {group.participants?.map((member) => {
                const memberId = member._id?.toString();
                const isMemberAdmin = memberId === getAdminId();
                const isCurrentUser = memberId === currentUserId;
                
                return (
                  <div
                    key={member._id}
                    className={`flex items-center justify-between p-3 bg-white rounded-lg border transition-shadow ${
                      isMemberAdmin ? 'border-yellow-200 bg-yellow-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="relative">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center overflow-hidden border-2 ${
                          isMemberAdmin ? 'border-yellow-400' : 'border-white'
                        } shadow`}>
                          {member.profilePic ? (
                            <img
                              src={member.profilePic}
                              alt={`${member.prénom} ${member.nom}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-lg font-bold text-gray-700">
                              {member.prénom?.charAt(0)}
                            </span>
                          )}
                        </div>
                        {isMemberAdmin && (
                          <div className="absolute -top-1 -right-1 bg-yellow-500 rounded-full p-1">
                            <FaCrown size={8} className="text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-800 text-sm">
                            {member.prénom} {member.nom}
                            {isCurrentUser && <span className="text-blue-500 ml-1">(Vous)</span>}
                          </p>
                        </div>
                        <p className="text-xs text-gray-500 truncate">{member.email}</p>
                        {isMemberAdmin && (
                          <p className="text-xs text-yellow-600 font-medium mt-1">👑 Administrateur</p>
                        )}
                      </div>
                    </div>

                    {/* ACTIONS SELON LE STATUT */}
                    {isAdmin && !isMemberAdmin && (
                      <div className="flex items-center gap-1 ml-2">
                        <button
                          onClick={() => handleTransferAdmin(member._id)}
                          disabled={actionLoading === `transfer-${member._id}`}
                          className="text-yellow-500 hover:text-yellow-700 text-sm disabled:opacity-50 p-2 bg-yellow-50 hover:bg-yellow-100 rounded-lg transition-colors"
                          title="Transférer l'administration"
                        >
                          {actionLoading === `transfer-${member._id}` ? (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-yellow-500"></div>
                          ) : (
                            <FaCrown size={14} />
                          )}
                        </button>
                        <button
                          onClick={() => handleRemoveMember(member._id)}
                          disabled={actionLoading === `remove-${member._id}`}
                          className="text-red-500 hover:text-red-700 text-sm disabled:opacity-50 p-2 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                          title="Retirer du groupe"
                        >
                          {actionLoading === `remove-${member._id}` ? (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                          ) : (
                            <FaUserMinus size={14} />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* BOUTON QUITTER LE GROUPE */}
            {!isAdmin && (
              <button
                onClick={handleLeaveGroup}
                disabled={actionLoading === 'leave-group'}
                className="w-full bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-3 font-medium shadow-md mt-4"
              >
                {actionLoading === 'leave-group' ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <FaSignOutAlt />
                )}
                <span>Quitter le groupe</span>
              </button>
            )}
          </div>
        )}

        {/* CONTENU ONGLET PARAMÈTRES */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            {isAdmin ? (
              <>
                {/* PARAMÈTRES ADMIN */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                  <h4 className="font-bold text-blue-800 mb-4 text-lg flex items-center gap-2">
                    <FaCrown className="text-yellow-500" />
                    Administration du groupe
                  </h4>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Photo du groupe
                      </label>
                      <label className="block w-full bg-white border-2 border-dashed border-gray-300 rounded-lg px-4 py-4 text-sm hover:border-blue-500 hover:bg-blue-50 disabled:opacity-50 transition-all cursor-pointer text-center">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                          disabled={uploadingPhoto || loading}
                        />
                        {uploadingPhoto ? (
                          <div className="flex items-center justify-center gap-3">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                            <span className="text-blue-600 font-medium">Téléchargement...</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-3">
                            <FaCamera className="text-blue-500 text-lg" />
                            <span className="text-blue-600 font-medium">Changer la photo</span>
                          </div>
                        )}
                      </label>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Nom du groupe
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newGroupName}
                          onChange={(e) => setNewGroupName(e.target.value)}
                          className="flex-1 border border-gray-300 rounded-lg px-4 py-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                          placeholder="Entrez le nouveau nom du groupe"
                        />
                        <button
                          onClick={handleUpdateGroupName}
                          disabled={actionLoading === 'update-name' || !newGroupName.trim()}
                          className="bg-green-500 text-white px-4 py-3 rounded-lg text-sm hover:bg-green-600 disabled:opacity-50 transition-colors flex items-center gap-2 font-medium"
                        >
                          {actionLoading === 'update-name' ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          ) : (
                            <FaCheck size={14} />
                          )}
                          Sauvegarder
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ZONE DANGEREUSE */}
                <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                  <h4 className="font-bold text-red-800 mb-4 text-lg flex items-center gap-2">
                    <FaExclamationTriangle />
                    Zone dangereuse
                  </h4>
                  <p className="text-sm text-red-600 mb-4">
                    La suppression du groupe est définitive. Tous les messages et données seront perdus.
                  </p>
                  <button
                    onClick={handleDeleteGroup}
                    disabled={actionLoading === 'delete-group'}
                    className="w-full bg-red-500 text-white rounded-lg px-4 py-3 text-sm hover:bg-red-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-3 font-medium shadow-md"
                  >
                    {actionLoading === 'delete-group' ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    ) : (
                      <FaTrash />
                    )}
                    <span>Supprimer définitivement le groupe</span>
                  </button>
                </div>
              </>
            ) : (
              // MESSAGE POUR LES NON-ADMINS
              <div className="text-center py-8">
                <div className="bg-gray-100 rounded-xl p-6 border border-gray-200">
                  <FaCrown className="text-yellow-500 text-3xl mx-auto mb-4" />
                  <h4 className="font-bold text-gray-700 mb-2">Accès restreint</h4>
                  <p className="text-gray-600 text-sm">
                    Seul l'administrateur du groupe peut modifier les paramètres.
                  </p>
                  {adminUser && (
                    <p className="text-gray-500 text-xs mt-2">
                      Administrateur: {adminUser.prénom} {adminUser.nom}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODAL AJOUTER DES MEMBRES */}
        {showAddMembers && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-60">
            <div className="bg-white rounded-xl p-6 w-80 max-w-full mx-4 max-h-[80vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg text-gray-800">Ajouter des membres</h3>
                <button
                  onClick={() => {
                    setShowAddMembers(false);
                    setSelectedMembers([]);
                  }}
                  className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <FaTimes />
                </button>
              </div>
              
              <div className="max-h-64 overflow-y-auto mb-4 border border-gray-200 rounded-lg bg-gray-50">
                {contacts.length > 0 ? (
                  contacts.map(contact => (
                    <div
                      key={contact._id}
                      className="flex items-center gap-3 p-3 hover:bg-white cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                      onClick={() => toggleMemberSelection(contact.contactId._id)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(contact.contactId._id)}
                        onChange={() => {}}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                      />
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-200 to-purple-200 flex items-center justify-center overflow-hidden border border-white shadow">
                        {contact.contactId.profilePic ? (
                          <img
                            src={contact.contactId.profilePic}
                            alt="Profile"
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-bold text-gray-700">
                            {contact.contactId.prénom?.charAt(0)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 text-sm">
                          {contact.contactId.prénom} {contact.contactId.nom}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {contact.contactId.email}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    <FaUsers className="text-3xl text-gray-400 mx-auto mb-3" />
                    <p className="font-medium">Aucun contact disponible</p>
                    <p className="text-sm mt-1">Tous vos contacts sont déjà dans le groupe</p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setShowAddMembers(false);
                    setSelectedMembers([]);
                  }}
                  disabled={actionLoading === 'add-members'}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors font-medium"
                >
                  Annuler
                </button>
                <button
                  onClick={handleAddMembers}
                  disabled={selectedMembers.length === 0 || actionLoading === 'add-members'}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center gap-2 font-medium"
                >
                  {actionLoading === 'add-members' ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                      Ajout...
                    </>
                  ) : (
                    `Ajouter (${selectedMembers.length})`
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}