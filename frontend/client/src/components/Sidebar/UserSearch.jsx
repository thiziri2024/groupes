// frontend/src/components/Sidebar/UserSearch.jsx
import { useState } from "react";
import API from "../../api/axios";
import { FaSearch, FaUserPlus } from "react-icons/fa";

export default function UserSearch({ onSendInvitation, auth }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const searchUsers = async (searchQuery) => {
    if (searchQuery.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const res = await API.get(`/users/search?q=${encodeURIComponent(searchQuery)}`);
      // Filter out current user from results
      const filteredResults = res.data.filter(user => user._id !== auth.user._id);
      setResults(filteredResults);
      console.log("🔍 Search results:", filteredResults);
    } catch (err) {
      console.error("Search error:", err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    searchUsers(value);
  };

  return (
    <div className="relative mb-4">
      {/* Search Input */}
      <div className="relative">
        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Rechercher des utilisateurs..."
          value={query}
          onChange={handleInputChange}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Search Results */}
      {results.length > 0 && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-60 overflow-y-auto z-10">
          {results.map((user) => (
            <div
              key={user._id}
              className="flex items-center justify-between p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="font-semibold text-sm truncate">
                    {user.prénom} {user.nom}
                  </p>
                  {user.username && (
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      @{user.username}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
                {user.status && (
                  <p className="text-xs text-gray-400">
                    {user.status === "En ligne" ? "🟢 En ligne" : "⚫ Hors ligne"}
                  </p>
                )}
              </div>
              
              <button
                onClick={() => onSendInvitation(user._id)}
                className="ml-2 bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600 transition-colors flex items-center justify-center"
                title="Envoyer une invitation"
              >
                <FaUserPlus size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {loading && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 p-3">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
            <span className="ml-2 text-sm text-gray-500">Recherche...</span>
          </div>
        </div>
      )}

      {query.length >= 2 && !loading && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 p-3">
          <p className="text-sm text-gray-500 text-center">Aucun utilisateur trouvé</p>
        </div>
      )}
    </div>
  );
}