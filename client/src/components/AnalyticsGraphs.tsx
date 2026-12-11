import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type FrequentIssue = {
  category: string;
  issues: number;
};

type FrequentCity = {
  city: string;
  issues: number;
};

const fetchFrequentIssues = async (): Promise<FrequentIssue[]> => {
  const response = await fetch('/api/analytics/categories');
  if (!response.ok) {
    throw new Error('Failed to fetch frequent issues');
  }
  return response.json();
};

const fetchFrequentCities = async (): Promise<FrequentCity[]> => {
  const response = await fetch('/api/analytics/cities');
  if (!response.ok) {
    throw new Error('Failed to fetch frequent cities');
  }
  return response.json();
};

const AnalyticsGraphs: React.FC = () => {
  const { data: issuesData, error: issuesError, isLoading: issuesLoading } = useQuery({
    queryKey: ['frequentIssues'],
    queryFn: fetchFrequentIssues,
  });

  const { data: citiesData, error: citiesError, isLoading: citiesLoading } = useQuery({
    queryKey: ['frequentCities'],
    queryFn: fetchFrequentCities,
  });

  if (issuesLoading || citiesLoading) {
    return <div>Loading analytics...</div>;
  }

  if (issuesError || citiesError) {
    return <div>Failed to load analytics data.</div>;
  }

  return (
    <div className="space-y-8 p-4 bg-white/5 backdrop-blur-sm border-white/10 rounded-lg">
      <h2 className="text-white text-xl font-semibold mb-4">Analytics</h2>
      <div>
        <h3 className="text-white font-medium mb-2">Highest Reported Issues</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={issuesData || []} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="category" stroke="#fff" />
            <YAxis stroke="#fff" />
            <Tooltip />
            <Legend />
            <Bar dataKey="issues" fill="#8884d8" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h3 className="text-white font-medium mb-2">Highest Reported Locations</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={citiesData || []} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="city" stroke="#fff" />
            <YAxis stroke="#fff" />
            <Tooltip />
            <Legend />
            <Bar dataKey="issues" fill="#82ca9d" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AnalyticsGraphs;
