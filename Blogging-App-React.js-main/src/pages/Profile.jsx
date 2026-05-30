import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from "firebase/firestore"; 
import { auth, db } from '../config/firebase/firebaseconfig';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const checkUser = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const uid = user.uid;
        console.log("Authenticated User UID:", uid);
        await UserData(uid);
      } else {
        console.log("User not signed in");
        navigate('/login');
      }
    });
    return () => checkUser();
  }, []);

  const UserData = async (uid) => {
    setLoading(true);
    try {
      const q = query(collection(db, "User"), where("UserId", "==", uid)); 
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        querySnapshot.forEach((doc) => {
          setData(doc.data());
        });
      } else {
        console.log("No user data found for this UID.");
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    signOut(auth)
      .then(() => {
        navigate('/login');
      })
      .catch((error) => {
        console.error('Sign-out error:', error);
      });
  };

  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center p-6">
      {loading ? (
        <div className="flex flex-col items-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <span className="mt-3 text-gray-500">Loading profile...</span>
        </div>
      ) : data ? (
        <div className="card w-full max-w-md bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-100">
          <div className="bg-gradient-to-r from-primary to-secondary h-32 w-full"></div>
          <div className="flex justify-center -mt-16">
            <div className="avatar">
              <div className="w-32 h-32 rounded-full ring ring-white ring-offset-base-100 ring-offset-2 overflow-hidden bg-neutral text-neutral-content flex items-center justify-center">
                {data.ImageUrl ? (
                  <img src={data.ImageUrl} alt="Profile" />
                ) : (
                  <span className="text-4xl font-bold uppercase">
                    {(data.FirstName || "U").charAt(0)}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="card-body items-center text-center p-6">
            <h2 className="card-title text-2xl font-bold text-gray-800">
              {data.FirstName} {data.LastName}
            </h2>
            <p className="text-gray-500 text-sm mb-4">{data.Email}</p>
            
            <div className="w-full border-t border-gray-100 my-4"></div>
            
            <div className="card-actions justify-end w-full gap-2">
              <button onClick={() => navigate('/dashboard')} className="btn btn-outline btn-primary flex-1">
                My Dashboard
              </button>
              <button onClick={handleLogout} className="btn btn-error text-white flex-1">
                Log Out
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-800">No profile found</h2>
          <p className="text-gray-500 mt-1">Please register or log in again.</p>
          <button onClick={() => navigate('/register')} className="btn btn-primary mt-4">
            Go to Register
          </button>
        </div>
      )}
    </div>
  );
};

export default Profile;