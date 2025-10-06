import React from 'react'

export const Login = () => {
  return (
    // Outer container for centering and minimum height
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      
      {/* Login Card Container */}
      <div className="w-full max-w-sm bg-white p-8 rounded-xl shadow-2xl border border-gray-200">
        
        {/* Title */}
        <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">Login 🔑</h1>
        
        {/* Form */}
        <form className="space-y-6">
          
          {/* Username/Email Field Group */}
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
              Username or Email
            </label>
            <input 
              type="text" 
              id="username"
              placeholder="Enter your username or email" 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition duration-150 ease-in-out" 
            />
          </div>
          
          {/* Password Field Group */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input 
              type="password" 
              id="password"
              placeholder="••••••••" // Changed to password type for security
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition duration-150 ease-in-out" 
            />
          </div>

          {/* Login Button */}
          <div>
            <button 
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 px-4 rounded-lg focus:outline-none focus:ring-4 focus:ring-amber-500 focus:ring-opacity-50 transition duration-150 ease-in-out transform hover:scale-[1.01]"
            >
              Log In
            </button>
          </div>
          
        </form>
        
        {/* Optional: Add a link for forgot password or sign up */}
        <div className="mt-6 text-center">
            <a href="#" className="text-sm text-amber-600 hover:text-amber-500 hover:underline">
                Forgot Password?
            </a>
        </div>
      </div>
    </div>
  )
}