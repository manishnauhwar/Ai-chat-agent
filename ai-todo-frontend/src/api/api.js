const API_URL = import.meta.env.VITE_API_URL;

export const sendMessageToAgent = async (message) => {
  const response = await fetch(`${API_URL}/agent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  
  const data = await response.json();
  return data.reply;
};
