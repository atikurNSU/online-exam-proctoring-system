// The message the server sent, or a general one when the server could not be reached.
export const errorMessage = (error) =>
    error.response?.data?.message || 'Could not reach the server. Please try again.';
