import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { collection, addDoc, getDocs, doc, deleteDoc, query, where, updateDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase/firebaseconfig';
import { onAuthStateChanged } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ToastContext';

const Dashboard = () => {
  const [data, setData] = useState([]); // For storing blog data
  const [loading, setLoading] = useState(true); // For loading state
  const [isSubmitting, setIsSubmitting] = useState(false); // For form submission state
  const [currentUser, setCurrentUser] = useState(null);
  const [authorDetails, setAuthorDetails] = useState(null);
  
  // Tab control for writing vs live preview
  const [activeTab, setActiveTab] = useState("write"); // "write" or "preview"

  // Edit states
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editMind, setEditMind] = useState("");
  const [editCategory, setEditCategory] = useState("");

  const navigate = useNavigate();
  const { showToast } = useToast();
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();

  // Watch form inputs for Live Preview tab
  const watchTitle = watch("Title", "");
  const watchMind = watch("mind", "");
  const watchCategory = watch("Category", "");

  // Fetch author details
  const fetchAuthorDetails = async (uid) => {
    try {
      const q = query(collection(db, "User"), where("UserId", "==", uid));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        querySnapshot.forEach((doc) => {
          setAuthorDetails(doc.data());
        });
      }
    } catch (error) {
      console.error("Error fetching author details:", error);
    }
  };

  // Fetch user's blogs from Firestore
  const fetchData = async (uid) => {
    setLoading(true);
    try {
      const q = query(collection(db, 'Blogs'), where('UserId', '==', uid));
      const querySnapshot = await getDocs(q);
      const userBlog = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Sort newest first
      userBlog.sort((a, b) => new Date(b.CreatedAt || 0) - new Date(a.CreatedAt || 0));
      setData(userBlog);
    } catch (error) {
      console.error('Error fetching data: ', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        await fetchAuthorDetails(user.uid);
        await fetchData(user.uid);
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
  }, []);

  // Delete a blog by its ID
  const deleteBlog = async (id) => {
    if (!window.confirm("Are you sure you want to delete this blog?")) return;
    try {
      await deleteDoc(doc(db, 'Blogs', id));
      showToast("Blog post deleted successfully", "info");
      if (currentUser) {
        fetchData(currentUser.uid); // Refresh data after deletion
      }
    } catch (error) {
      console.error('Error deleting document: ', error);
      showToast('Error deleting document: ' + error.message, 'error');
    }
  };

  // Add a new blog
  const onSubmit = async (formData) => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'Blogs'), {
        Title: formData.Title,
        mind: formData.mind,
        Category: formData.Category,
        UserId: currentUser.uid,
        AuthorName: authorDetails ? `${authorDetails.FirstName} ${authorDetails.LastName}` : "Anonymous",
        AuthorImage: authorDetails ? authorDetails.ImageUrl : "",
        CreatedAt: new Date().toISOString(),
      });
      showToast("Blog post published successfully!", "success");
      fetchData(currentUser.uid); // Refresh data after adding
      reset(); // Reset form fields
      setActiveTab("write"); // Return to write view
    } catch (error) {
      console.error('Error adding document: ', error);
      showToast('Error publishing blog: ' + error.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Start inline editing
  const startEdit = (item) => {
    setEditingId(item.id);
    setEditTitle(item.Title);
    setEditMind(item.mind);
    setEditCategory(item.Category || "Tech");
  };

  // Save edited blog
  const saveEdit = async (id) => {
    if (!editTitle.trim() || !editMind.trim() || !editCategory) {
      showToast("Title, category, and content cannot be empty", "error");
      return;
    }
    try {
      await updateDoc(doc(db, 'Blogs', id), {
        Title: editTitle,
        mind: editMind,
        Category: editCategory,
      });
      showToast("Blog post updated successfully!", "success");
      setEditingId(null);
      if (currentUser) {
        fetchData(currentUser.uid);
      }
    } catch (error) {
      console.error('Error updating document: ', error);
      showToast('Error updating document: ' + error.message, 'error');
    }
  };

  // --- Calculate Analytics Dashboard Stats ---
  const totalBlogs = data.length;
  const totalWords = data.reduce((acc, curr) => acc + (curr.mind ? curr.mind.trim().split(/\s+/).length : 0), 0);
  
  const categoryCounts = data.reduce((acc, curr) => {
    if (curr.Category) {
      acc[curr.Category] = (acc[curr.Category] || 0) + 1;
    }
    return acc;
  }, {});
  
  let topCategory = "N/A";
  let maxCount = 0;
  Object.entries(categoryCounts).forEach(([cat, count]) => {
    if (count > maxCount) {
      maxCount = count;
      topCategory = cat;
    }
  });

  const estimatedReadTime = Math.max(totalBlogs, Math.round(totalWords / 200)) + " min";

  return (
    <div className="bg-base-200 text-base-content min-h-screen p-6 transition-colors duration-300 animate-page-entry">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-extrabold font-serif mb-6 text-base-content">Dashboard</h1>
        
        {/* --- Analytics Stats Panel --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-base-100 shadow border border-base-300 rounded-2xl p-4 text-center transition-all hover:shadow-lg">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Total Stories</div>
            <div className="text-3xl font-extrabold text-primary">{totalBlogs}</div>
          </div>
          <div className="bg-base-100 shadow border border-base-300 rounded-2xl p-4 text-center transition-all hover:shadow-lg">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Total Words</div>
            <div className="text-3xl font-extrabold text-secondary">{totalWords}</div>
          </div>
          <div className="bg-base-100 shadow border border-base-300 rounded-2xl p-4 text-center transition-all hover:shadow-lg">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Reading Time</div>
            <div className="text-3xl font-extrabold text-accent">{estimatedReadTime}</div>
          </div>
          <div className="bg-base-100 shadow border border-base-300 rounded-2xl p-4 text-center transition-all hover:shadow-lg">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Top Category</div>
            <div className="text-lg font-extrabold uppercase tracking-wide text-success truncate mt-1.5">
              {topCategory}
            </div>
          </div>
        </div>

        {/* Form and Preview Layout */}
        <div className="bg-base-100 shadow-xl border border-base-300 rounded-2xl p-6 mb-8 transition-colors duration-300">
          
          {/* Header & Tabs */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-base-200 pb-4 mb-6 gap-3">
            <h2 className="text-xl font-bold text-base-content">Publish a New Blog</h2>
            <div className="tabs tabs-boxed bg-base-200">
              <button 
                type="button" 
                onClick={() => setActiveTab("write")} 
                className={`tab ${activeTab === 'write' ? 'tab-active bg-primary text-white font-bold' : ''}`}
              >
                Write Content
              </button>
              <button 
                type="button" 
                onClick={() => setActiveTab("preview")} 
                className={`tab ${activeTab === 'preview' ? 'tab-active bg-primary text-white font-bold' : ''}`}
              >
                Live Card Preview
              </button>
            </div>
          </div>

          {/* Tab content */}
          {activeTab === "write" ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="Title"
                  className="input input-bordered w-full bg-base-100 hover:border-primary focus:border-primary text-base-content font-semibold"
                  {...register('Title', { required: true })}
                />
                {errors.Title && <span className="text-error text-sm mt-1 block">This field is required</span>}
              </div>

              <div>
                <select
                  className="select select-bordered w-full bg-base-100 hover:border-primary focus:border-primary text-base-content"
                  {...register('Category', { required: true })}
                >
                  <option value="">Select Category</option>
                  <option value="Tech">Tech</option>
                  <option value="Lifestyle">Lifestyle</option>
                  <option value="Finance">Finance</option>
                  <option value="Creative">Creative</option>
                  <option value="Travel">Travel</option>
                </select>
                {errors.Category && <span className="text-error text-sm mt-1 block">Please select a category</span>}
              </div>

              <div>
                <textarea
                  rows="5"
                  placeholder="What is on your mind..."
                  className="textarea textarea-bordered w-full bg-base-100 hover:border-primary focus:border-primary text-base-content leading-relaxed"
                  {...register('mind', { required: true })}
                ></textarea>
                {errors.mind && <span className="text-error text-sm mt-1 block">This field is required</span>}
              </div>

              <button className="btn btn-primary px-8" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span> Publishing...
                  </>
                ) : "Publish Blog"}
              </button>
            </form>
          ) : (
            /* Live Card Preview rendering in real-time */
            <div className="flex flex-col items-center py-6">
              <div className="card w-full max-w-md bg-base-100 shadow-2xl border border-primary/20 rounded-2xl overflow-hidden animate-card-fade">
                <div className="card-body p-6 text-left">
                  <div className="flex justify-between items-center mb-3">
                    <span className="badge badge-secondary badge-sm uppercase tracking-wider font-bold text-[10px]">
                      {watchCategory || "Category"}
                    </span>
                    <span className="text-xs text-base-content opacity-60 font-semibold">
                      {Math.max(1, Math.round(watchMind.trim().split(/\s+/).length / 200))} min read
                    </span>
                  </div>
                  <h3 className="text-xl font-bold font-serif mb-2 text-base-content truncate">
                    {watchTitle || "Your Blog Title Goes Here"}
                  </h3>
                  <p className="text-base-content opacity-70 text-sm line-clamp-3 leading-relaxed mb-4 whitespace-pre-wrap">
                    {watchMind || "Write content to see the live rendering feed mock card change dynamically. Type anything!"}
                  </p>
                </div>
                <div className="bg-base-200/50 px-6 py-4 border-t border-base-300 flex items-center gap-3">
                  <div className="avatar">
                    <div className="w-9 h-9 rounded-full ring ring-primary/40 overflow-hidden bg-neutral text-neutral-content flex items-center justify-center">
                      {authorDetails?.ImageUrl ? (
                        <img src={authorDetails.ImageUrl} alt="Author" />
                      ) : (
                        <span className="text-sm font-bold uppercase">
                          {(authorDetails?.FirstName || "U").charAt(0)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-base-content leading-none">
                      {authorDetails ? `${authorDetails.FirstName} ${authorDetails.LastName}` : "Your Name"}
                    </h4>
                    <span className="text-[10px] text-base-content opacity-50">Just now</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-4">
                This is a mock card representing exactly how your post will render on the homepage feed.
              </p>
            </div>
          )}
        </div>

        {/* Display the list of blogs */}
        <div className="bg-base-100 shadow-xl border border-base-300 rounded-2xl p-6 transition-colors duration-300">
          <h2 className="text-2xl font-bold font-serif mb-6 text-base-content">My Blogs</h2>

          {loading ? (
            <div className="flex justify-center items-center py-10">
              <span className="loading loading-spinner loading-lg text-primary"></span>
              <span className="ml-3 text-base-content opacity-75">Loading your blogs...</span>
            </div>
          ) : data.length > 0 ? (
            <div className="space-y-6">
              {data.map((item) => (
                <div key={item.id} className="border-b border-base-300 pb-6 last:border-0 last:pb-0">
                  {editingId === item.id ? (
                    <div className="space-y-3 bg-base-200 p-4 rounded-xl border border-base-300">
                      <div>
                        <label className="label text-xs font-bold text-base-content opacity-70 uppercase p-0 mb-1">Edit Title</label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="input input-bordered w-full bg-base-100 text-base-content"
                        />
                      </div>
                      <div>
                        <label className="label text-xs font-bold text-base-content opacity-70 uppercase p-0 mb-1">Edit Category</label>
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          className="select select-bordered w-full bg-base-100 text-base-content"
                        >
                          <option value="Tech">Tech</option>
                          <option value="Lifestyle">Lifestyle</option>
                          <option value="Finance">Finance</option>
                          <option value="Creative">Creative</option>
                          <option value="Travel">Travel</option>
                        </select>
                      </div>
                      <div>
                        <label className="label text-xs font-bold text-base-content opacity-70 uppercase p-0 mb-1">Edit Content</label>
                        <textarea
                          rows="4"
                          value={editMind}
                          onChange={(e) => setEditMind(e.target.value)}
                          className="textarea textarea-bordered w-full bg-base-100 text-base-content"
                        ></textarea>
                      </div>
                      <div className="flex gap-2">
                        <button className="btn btn-success btn-sm text-white" onClick={() => saveEdit(item.id)}>
                          Save
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="animate-card-fade">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="badge badge-secondary badge-sm mb-1.5 font-bold uppercase tracking-wider text-[10px]">{item.Category || 'Tech'}</span>
                          <h3 className="text-xl font-bold text-base-content hover:text-primary transition-colors duration-200">{item.Title}</h3>
                        </div>
                        <div className="flex gap-2">
                          <button className="btn btn-outline btn-xs btn-primary hover:text-white" onClick={() => startEdit(item)}>
                            Edit
                          </button>
                          <button className="btn btn-outline btn-xs btn-error hover:text-white" onClick={() => deleteBlog(item.id)}>
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="text-base-content opacity-80 whitespace-pre-wrap mb-3 leading-relaxed">{item.mind}</p>
                      {item.CreatedAt && (
                        <span className="text-xs text-base-content opacity-50">
                          Published: {new Date(item.CreatedAt).toLocaleDateString()} at {new Date(item.CreatedAt).toLocaleTimeString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-base-content opacity-60">No blogs found. Go ahead and publish your first one!</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;