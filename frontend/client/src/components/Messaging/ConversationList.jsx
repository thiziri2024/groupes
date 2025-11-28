export default function ConversationList({
  conversations,
  selectConversation,
}) {
  return (
    <div>
      {conversations.length === 0 ? (
        <p className="text-gray-500">Aucune conversation</p>
      ) : (
        conversations.map((conv) => (
          <div
            key={conv._id}
            className="p-2 cursor-pointer hover:bg-gray-200 rounded"
            onClick={() => selectConversation(conv)} // Ouvre ChatWindow
          >
            <p className="font-bold">{conv.name || "Conversation sans nom"}</p>
            <p className="text-sm text-gray-600">
              {conv.lastMessage?.text?.slice(0, 30) || "Pas encore de message"}
            </p>
          </div>
        ))
      )}
    </div>
  );
}
