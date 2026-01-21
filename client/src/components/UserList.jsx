import React from 'react';

const UserList = ({ users, currentUser, isConnected }) => {
    return (
        <div className="user-list">
            <div className="user-list-header">
                <h3>👥 Online Users</h3>
                <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
                    {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
                </span>
            </div>

            <div className="users">
                {users.length === 0 ? (
                    <p className="no-users">Waiting for users to join...</p>
                ) : (
                    users.map(user => (
                        <div key={user.id} className="user-item">
                            <div
                                className="user-color-indicator"
                                style={{ backgroundColor: user.color }}
                            />
                            <span className="user-name">
                                {user.name}
                                {currentUser && user.id === currentUser.id && ' (You)'}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default UserList;
