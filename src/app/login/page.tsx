"use client";

import Image from "next/image";
import eBachatgat from "../../assets/bootsplash_ebachagat.png";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
// Remove this import - cookies() only works in Server Components
import axios from "axios";
import { buildApiUrl, getAuthHeadersWithoutContentType, API_CONFIG } from "../../constants/api";

export default function Login() {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isVerifyingToken, setIsVerifyingToken] = useState(true);
    const router = useRouter();

    // Get token from cookies
    const getTokenFromCookies = () => {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
            const [name, value] = cookie.trim().split('=');
            if (name === 'token') {
                return value;
            }
        }
        return null;
    };

    // Verify token
    const verifyToken = useCallback(async () => {
        try {
            const token = getTokenFromCookies();
            
            if (!token) {
                setIsVerifyingToken(false);
                return;
            }

            const response = await axios.get(
                buildApiUrl(API_CONFIG.ENDPOINTS.AUTH_VERIFY_TOKEN),
                {
                    headers: getAuthHeadersWithoutContentType(token)
                }
            );

            if (response.data.valid) {
                // Token is valid, redirect to dashboard
                router.push('/dashboard');
            } else {
                // Token is invalid, clear cookies and stay on login page
                document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                document.cookie = "admin_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                setIsVerifyingToken(false);
            }
        } catch (error) {
            console.error("Token verification failed:", error);
            // Clear invalid cookies
            document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
            document.cookie = "admin_id=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
            setIsVerifyingToken(false);
        }
    }, [router]);

    // Verify token on component mount
    useEffect(() => {
        verifyToken();
    }, [verifyToken]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault(); // Prevent default form submission
        console.log("Login", email, password);
        if (email && password) {
            await axios.post(buildApiUrl(API_CONFIG.ENDPOINTS.ADMIN_LOGIN), {
                email: email,
                password: password
            }).then(async (response) => {
                const data = response.data || {};
                console.log("data login",data);
                if (data.token) {
                    // Set cookie on client side
                    document.cookie = `token=${data.token}; path=/; max-age=${60 * 60 * 24 * 1}`; // 1 days
                    document.cookie = `admin_id=${data?.data?.id}; path=/; max-age=${60 * 60 * 24 * 1}`; // 1 days
                        
                    // Redirect to dashboard
                    router.push('/dashboard');
                } else {
                    alert("Invalid email or password");
                }
            }).catch((error) => {
                console.log(error);
            });
        } else {
            alert("Invalid email or password");
        }
    }

    // Show loading state while verifying token
    if (isVerifyingToken) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    <p className="mt-4 text-gray-600">Verifying your session...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col lg:flex-row">
            {/* Left Side - Logo */}
            <div className="flex-1 lg:min-h-screen min-h-[40vh] bg-gradient-to-br from-blue-600 to-purple-700 flex items-center justify-center p-8">
                <div className="text-center">
                    <div className="mb-8">
                        <Image
                            src={eBachatgat}
                            alt="EbaChatGat Logo"
                            width={150}
                            height={250}
                            className="mx-auto lg:w-[200px] lg:h-[200px]"
                        />
                    </div>
                    <h1 className="text-2xl lg:text-4xl font-bold text-white mb-4">EbaChatGat</h1>
                    <p className="text-lg lg:text-xl text-blue-100">Welcome back to your dashboard</p>
                </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="flex-1 bg-white flex items-center justify-center p-8">
                <div className="w-full max-w-md">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">Sign In</h2>
                        <p className="text-gray-600">Enter your credentials to access your account</p>
                    </div>

                    <form className="space-y-6" onSubmit={handleLogin}>
                        {/* Email Input */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                Email Address
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200 text-gray-900 placeholder-gray-500"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>

                        {/* Password Input */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                                Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                required
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200 text-gray-900 placeholder-gray-500"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>

                        {/* Remember Me & Forgot Password */}
                        {/* <div className="flex items-center justify-between">
                            <div className="flex items-center">
                                <input
                                    id="remember-me"
                                    name="remember-me"
                                    type="checkbox"
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                />
                                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                                    Remember me
                                </label>
                            </div>
                            <a href="#" className="text-sm text-blue-600 hover:text-blue-500">
                                Forgot password?
                            </a>
                        </div> */}

                        {/* Login Button */}
                        <button
                            type="submit"
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 transform hover:scale-105"
                            // onClick={() => handleLogin()}
                        >
                            Sign In
                        </button>
                    </form>

                    {/* Additional Links */}
                    {/* <div className="mt-6 text-center">
                        <p className="text-sm text-gray-600">
                            Don't have an account?{' '}
                            <a href="#" className="text-blue-600 hover:text-blue-500 font-medium">
                                Sign up here
                            </a>
                        </p>
                    </div> */}
                </div>
            </div>
        </div>
    );
}