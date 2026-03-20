// hooks/useNotification.js
import { useState, useCallback } from 'react';

const useNotification = () => {
  const [notification, setNotification] = useState({
    visible: false,
    type: 'success',
    message: '',
  });

  const showNotification = useCallback((type, message) => {
    setNotification({
      visible: true,
      type,
      message,
    });
  }, []);

  const hideNotification = useCallback(() => {
    setNotification(prev => ({
      ...prev,
      visible: false,
    }));
  }, []);

  return {
    notification,
    showNotification,
    hideNotification,
  };
};

export default useNotification;
