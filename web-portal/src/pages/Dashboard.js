import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { tasksAPI, scoresAPI, benefitsAPI, usersAPI } from '../services/api';
import {
  ClipboardList,
  TrendingUp,
  Gift,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  Settings
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load data based on user role
      const [taskStats, scoreStats, benefitStats, userStats] = await Promise.all([
        tasksAPI.getTaskStats(),
        scoresAPI.getMyScore(),
        benefitsAPI.getMyBenefits(),
        user?.role === 'admin' || user?.role === 'team-leader' 
          ? usersAPI.getUserStats() 
          : Promise.resolve({})
      ]);

      setStats({
        tasks: taskStats.data,
        scores: scoreStats.data,
        benefits: benefitStats.data,
        users: userStats.data
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleBasedStats = () => {
    if (user?.role === 'admin') {
      return [
        {
          name: 'Total Users',
          value: stats.users?.totalUsers || 0,
          icon: Users,
          color: 'bg-blue-500',
          change: '+12%',
          changeType: 'positive'
        },
        {
          name: 'Total Teams',
          value: stats.users?.totalTeams || 0,
          icon: Users,
          color: 'bg-green-500',
          change: '+5%',
          changeType: 'positive'
        },
        {
          name: 'Total Tasks',
          value: stats.tasks?.totalTasks || 0,
          icon: ClipboardList,
          color: 'bg-purple-500',
          change: '+8%',
          changeType: 'positive'
        },
        {
          name: 'Active Benefits',
          value: stats.benefits?.totalBenefits || 0,
          icon: Gift,
          color: 'bg-yellow-500',
          change: '+15%',
          changeType: 'positive'
        }
      ];
    } else if (user?.role === 'team-leader') {
      return [
        {
          name: 'Team Members',
          value: stats.users?.totalUsers || 0,
          icon: Users,
          color: 'bg-blue-500',
          change: '+2',
          changeType: 'positive'
        },
        {
          name: 'Pending Tasks',
          value: stats.tasks?.pendingTasks || 0,
          icon: Clock,
          color: 'bg-yellow-500',
          change: '5 new',
          changeType: 'neutral'
        },
        {
          name: 'Team Score',
          value: stats.scores?.currentScore || 0,
          icon: TrendingUp,
          color: 'bg-green-500',
          change: '+3',
          changeType: 'positive'
        },
        {
          name: 'Completed Tasks',
          value: stats.tasks?.approvedTasks || 0,
          icon: CheckCircle,
          color: 'bg-purple-500',
          change: '+12',
          changeType: 'positive'
        }
      ];
    } else {
      // Gig Worker
      return [
        {
          name: 'My Score',
          value: stats.scores?.currentScore || 0,
          icon: TrendingUp,
          color: 'bg-green-500',
          change: '+5',
          changeType: 'positive'
        },
        {
          name: 'Total Tasks',
          value: stats.tasks?.totalTasks || 0,
          icon: ClipboardList,
          color: 'bg-blue-500',
          change: '+3',
          changeType: 'positive'
        },
        {
          name: 'Approved Tasks',
          value: stats.tasks?.approvedTasks || 0,
          icon: CheckCircle,
          color: 'bg-purple-500',
          change: '+2',
          changeType: 'positive'
        },
        {
          name: 'Pending Tasks',
          value: stats.tasks?.pendingTasks || 0,
          icon: Clock,
          color: 'bg-yellow-500',
          change: '1',
          changeType: 'neutral'
        }
      ];
    }
  };

  const getQuickActions = () => {
    if (user?.role === 'gig-worker') {
      return [
        { name: 'Submit New Task', href: '/tasks', icon: ClipboardList, color: 'bg-blue-500' },
        { name: 'Check Benefits', href: '/benefits', icon: Gift, color: 'bg-green-500' },
        { name: 'View My Score', href: '/scores', icon: TrendingUp, color: 'bg-purple-500' }
      ];
    } else if (user?.role === 'team-leader') {
      return [
        { name: 'Review Tasks', href: '/tasks', icon: ClipboardList, color: 'bg-yellow-500' },
        { name: 'Team Scores', href: '/scores', icon: TrendingUp, color: 'bg-green-500' },
        { name: 'Manage Team', href: '/users', icon: Users, color: 'bg-blue-500' }
      ];
    } else {
      return [
        { name: 'System Overview', href: '/admin', icon: Settings, color: 'bg-purple-500' },
        { name: 'Manage Users', href: '/users', icon: Users, color: 'bg-blue-500' },
        { name: 'View Reports', href: '/admin', icon: TrendingUp, color: 'bg-green-500' }
      ];
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner h-8 w-8"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center">
          <div className="h-12 w-12 bg-primary-100 rounded-full flex items-center justify-center">
            <User className="h-6 w-6 text-primary-600" />
          </div>
          <div className="ml-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back, {user?.firstName}!
            </h1>
            <p className="text-gray-600">
              Here's what's happening with your {user?.role === 'gig-worker' ? 'tasks and performance' : 'team and system'} today.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {getRoleBasedStats().map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className={`${stat.color} rounded-lg p-3`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
              </div>
            </div>
            <div className="mt-4">
              <span className={`inline-flex items-center text-sm ${
                stat.changeType === 'positive' ? 'text-green-600' : 
                stat.changeType === 'negative' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {stat.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {getQuickActions().map((action, index) => (
            <a
              key={index}
              href={action.href}
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors duration-200"
            >
              <div className={`${action.color} rounded-lg p-2`}>
                <action.icon className="h-5 w-5 text-white" />
              </div>
              <span className="ml-3 text-sm font-medium text-gray-900">{action.name}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-green-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-900">Task "Website Development" was approved</p>
              <p className="text-xs text-gray-500">2 hours ago</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-900">Performance score updated to 85</p>
              <p className="text-xs text-gray-500">1 day ago</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
              <Gift className="h-4 w-4 text-yellow-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-900">Eligible for bonus benefit</p>
              <p className="text-xs text-gray-500">3 days ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
