import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase/firebaseconfig';
import { useToast } from '../components/ToastContext';

const Home = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filtering States
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [filterAuthor, setFilterAuthor] = useState(null); // Author Name to filter by
  
  // Modal State
  const [selectedBlog, setSelectedBlog] = useState(null);

  const { showToast } = useToast();

  const getData = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'Blogs'));
      const blogsList = [];
      querySnapshot.forEach((doc) => {
        blogsList.push({ id: doc.id, ...doc.data() });
      });
      
      // Sort newest first
      blogsList.sort((a, b) => new Date(b.CreatedAt || 0) - new Date(a.CreatedAt || 0));
      setData(blogsList);
    } catch (error) {
      console.error('Error fetching data: ', error);
      showToast('Failed to fetch stories: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  // Filter logic
  const filteredBlogs = data.filter((blog) => {
    const matchesSearch = 
      (blog.Title || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
      (blog.AuthorName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (blog.mind || "").toLowerCase().includes(searchQuery.toLowerCase());
      
    const matchesCategory = activeCategory === "All" || blog.Category === activeCategory;
    
    const matchesAuthor = !filterAuthor || blog.AuthorName === filterAuthor;
    
    return matchesSearch && matchesCategory && matchesAuthor;
  });

  const categories = ["All", "Tech", "Lifestyle", "Finance", "Creative", "Travel"];

  // Helper to calculate reading time
  const getReadingTime = (text) => {
    if (!text) return "1 min read";
    const words = text.split(/\s+/).length;
    const minutes = Math.max(1, Math.round(words / 200));
    return `${minutes} min read`;
  };

  // Helper to copy simulated link to clipboard
  const handleShare = (e, blog) => {
    e.stopPropagation(); // Prevent card click opening the modal
    const dummyUrl = `${window.location.origin}/stories/${blog.id}`;
    navigator.clipboard.writeText(dummyUrl)
      .then(() => {
        showToast("Article share link copied to clipboard!", "success");
      })
      .catch((err) => {
        showToast("Could not copy link", "error");
      });
  };

  return (
    <div className="bg-base-200 text-base-content min-h-screen p-6 transition-colors duration-300 animate-page-entry">
      <div className="max-w-5xl mx-auto">
        {/* Header Hero Section */}
        <div className="text-center py-12 md:py-16">
          <h1 className="text-5xl md:text-6xl font-extrabold font-serif mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Good Morning, Readers!
          </h1>
          <p className="text-base-content opacity-70 text-lg md:text-xl max-w-xl mx-auto">
            Discover articles, ideas, and stories from developers, designers, and creatives around the globe.
          </p>
        </div>

        {/* Active Filters Panel (if filtering by author) */}
        {filterAuthor && (
          <div className="flex items-center gap-3 bg-primary/10 border border-primary/20 rounded-2xl p-4 mb-6 animate-card-fade">
            <span className="text-sm font-semibold text-primary">
              Filtering stories by <strong>{filterAuthor}</strong>
            </span>
            <button
              onClick={() => setFilterAuthor(null)}
              className="btn btn-xs btn-circle btn-primary text-white"
              title="Clear Filter"
            >
              ✕
            </button>
          </div>
        )}

        {/* Search and Filters Bar */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-base-100 shadow-xl border border-base-300 rounded-2xl p-4 mb-8 transition-colors duration-300">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 opacity-60 text-base-content"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 70 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search blogs, authors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input input-bordered w-full pl-10 bg-base-100 text-base-content hover:border-primary focus:border-primary"
            />
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2 justify-center">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`btn btn-sm rounded-full transition-all duration-200 ${
                  activeCategory === cat
                    ? "btn-primary shadow-md shadow-primary/20 text-white"
                    : "btn-ghost hover:bg-base-200 text-base-content opacity-80"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Blogs Container */}
        {loading ? (
          <div className="flex justify-center items-center py-20 bg-base-100 rounded-2xl shadow border border-base-300">
            <span className="loading loading-spinner loading-lg text-primary"></span>
            <span className="ml-3 text-lg font-semibold text-base-content opacity-75">Fetching stories...</span>
          </div>
        ) : filteredBlogs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredBlogs.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedBlog(item);
                  showToast("Opened article reader modal", "info", 1500);
                }}
                className="card bg-base-100 shadow-lg hover:shadow-2xl border border-base-300 hover:border-primary/30 rounded-2xl overflow-hidden hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col justify-between animate-card-fade"
              >
                <div className="card-body p-6">
                  {/* Category Pill and Read Time */}
                  <div className="flex justify-between items-center mb-3">
                    <span className="badge badge-secondary badge-sm uppercase tracking-wider font-bold text-[10px]">
                      {item.Category || "Tech"}
                    </span>
                    <span className="text-xs text-base-content opacity-60 font-semibold">
                      {getReadingTime(item.mind)}
                    </span>
                  </div>

                  {/* Title & Excerpt */}
                  <h3 className="text-xl font-bold font-serif mb-2 text-base-content hover:text-primary transition-colors line-clamp-2">
                    {item.Title}
                  </h3>
                  <p className="text-base-content opacity-70 text-sm line-clamp-3 leading-relaxed mb-4">
                    {item.mind}
                  </p>
                </div>

                {/* Card Footer Author Profile */}
                <div className="bg-base-200/50 px-6 py-4 border-t border-base-300 flex items-center justify-between transition-colors duration-300">
                  <div 
                    onClick={(e) => {
                      e.stopPropagation(); // Avoid opening the details modal
                      setFilterAuthor(item.AuthorName);
                    }}
                    className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                    title={`View more posts by ${item.AuthorName || "Author"}`}
                  >
                    <div className="avatar">
                      <div className="w-9 h-9 rounded-full ring ring-primary/40 overflow-hidden bg-neutral text-neutral-content flex items-center justify-center">
                        {item.AuthorImage ? (
                          <img src={item.AuthorImage} alt={item.AuthorName || "Author"} />
                        ) : (
                          <span className="text-sm font-bold uppercase">
                            {(item.AuthorName || "A").charAt(0)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800 dark:text-gray-100 text-xs leading-none">
                        {item.AuthorName || "Anonymous Author"}
                      </h4>
                      {item.CreatedAt && (
                        <span className="text-[10px] text-base-content opacity-50">
                          {new Date(item.CreatedAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Share button */}
                  <button
                    onClick={(e) => handleShare(e, item)}
                    className="btn btn-ghost btn-circle btn-sm text-base-content opacity-75 hover:opacity-100"
                    title="Copy Share Link"
                  >
                    <svg className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                      <path d="M18,16.08C17.24,16.08 16.56,16.38 16.04,16.85L8.91,12.7C8.96,12.47 9,12.24 9,12C9,11.76 8.96,11.53 8.91,11.3L15.96,7.19C16.5,7.69 17.21,8 18,8A3,3 0 0,0 21,5A3,3 0 0,0 18,2A3,3 0 0,0 15,5C15,5.24 15.04,5.47 15.09,5.7L8.04,9.81C7.5,9.31 6.79,9 6,9A3,3 0 0,0 3,12A3,3 0 0,0 6,15C6.79,15 7.5,14.69 8.04,14.19L15.16,18.34C15.11,18.55 15.13,18.77 15.13,19A3,3 0 0,0 18.13,22A3,3 0 0,0 21.13,19A3,3 0 0,0 18.13,16.08Z"/>
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-base-100 rounded-2xl shadow-md border border-base-300 transition-colors duration-300">
            <svg
              className="mx-auto h-12 w-12 opacity-40 text-base-content"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="mt-4 text-lg font-bold text-base-content">No blogs found</h3>
            <p className="mt-1 text-sm text-base-content opacity-60">
              Try adjusting your keywords or category filters.
            </p>
          </div>
        )}

        {/* Detailed Blog Reader Modal */}
        {selectedBlog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-base-100 border border-base-300 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col transition-colors duration-300 animate-page-entry">
              {/* Modal Header */}
              <div className="p-6 border-b border-base-300 flex justify-between items-center">
                <span className="badge badge-secondary uppercase tracking-widest font-bold text-[10px] py-2 px-3">
                  {selectedBlog.Category || "Tech"}
                </span>
                <button
                  onClick={() => setSelectedBlog(null)}
                  className="btn btn-sm btn-circle btn-ghost text-base-content"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body (Scrollable) */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {/* Blog Title */}
                <h2 className="text-3xl font-extrabold font-serif leading-tight text-base-content">
                  {selectedBlog.Title}
                </h2>

                {/* Author Metadata Panel */}
                <div className="flex items-center justify-between bg-base-200/50 p-3 rounded-xl border border-base-300">
                  <div className="flex items-center gap-3">
                    <div className="avatar">
                      <div className="w-11 h-11 rounded-full ring ring-primary overflow-hidden bg-neutral text-neutral-content flex items-center justify-center">
                        {selectedBlog.AuthorImage ? (
                          <img src={selectedBlog.AuthorImage} alt={selectedBlog.AuthorName} />
                        ) : (
                          <span className="text-sm font-bold uppercase">
                            {(selectedBlog.AuthorName || "A").charAt(0)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-base-content">
                        {selectedBlog.AuthorName || "Anonymous Author"}
                      </h4>
                      <div className="flex gap-2 items-center text-xs text-base-content opacity-60">
                        <span>
                          {selectedBlog.CreatedAt &&
                            new Date(selectedBlog.CreatedAt).toLocaleDateString(undefined, {
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                        </span>
                        <span>•</span>
                        <span>{getReadingTime(selectedBlog.mind)}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Share button in modal */}
                  <button 
                    onClick={(e) => handleShare(e, selectedBlog)}
                    className="btn btn-outline btn-sm btn-primary rounded-xl font-bold gap-1 text-xs"
                  >
                    <svg className="w-3.5 h-3.5 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                      <path d="M18,16.08C17.24,16.08 16.56,16.38 16.04,16.85L8.91,12.7C8.96,12.47 9,12.24 9,12C9,11.76 8.96,11.53 8.91,11.3L15.96,7.19C16.5,7.69 17.21,8 18,8A3,3 0 0,0 21,5A3,3 0 0,0 18,2A3,3 0 0,0 15,5C15,5.24 15.04,5.47 15.09,5.7L8.04,9.81C7.5,9.31 6.79,9 6,9A3,3 0 0,0 3,12A3,3 0 0,0 6,15C6.79,15 7.5,14.69 8.04,14.19L15.16,18.34C15.11,18.55 15.13,18.77 15.13,19A3,3 0 0,0 18.13,22A3,3 0 0,0 21.13,19A3,3 0 0,0 18.13,16.08Z"/>
                    </svg>
                    Copy Link
                  </button>
                </div>

                {/* Blog Content */}
                <p className="text-base-content opacity-85 text-base md:text-lg leading-relaxed whitespace-pre-wrap font-sans">
                  {selectedBlog.mind}
                </p>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-base-200/40 border-t border-base-300 flex justify-end">
                <button
                  onClick={() => setSelectedBlog(null)}
                  className="btn btn-outline btn-sm font-bold"
                >
                  Close Reader
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;