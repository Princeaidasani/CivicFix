import React, { useEffect, useState } from "react";
import MainLayout from "../components/layouts/MainLayout";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "../components/ui/button";

type CityIssuesData = {
  city: string;
  issues: number;
};

type CategoryIssuesData = {
  category: string;
  issues: number;
};

export default function Analytics() {
  const [location, navigate] = useLocation();
  const [cityData, setCityData] = useState<CityIssuesData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryIssuesData[]>([]);

  // Fetch data for major cities from where issues are reported
  const { data: cityIssuesResponse } = useQuery<{ city: string; issues: number }[]>({
    queryKey: ["/api/analytics/cities"],
    // Assuming this endpoint returns data in the form [{ city: "CityName", issues: number }, ...]
  });

  // Fetch data for number of issues by category
  const { data: categoryIssuesResponse } = useQuery<{ category: string; issues: number }[]>({
    queryKey: ["/api/analytics/categories"],
    // Assuming this endpoint returns data in the form [{ category: "CategoryName", issues: number }, ...]
  });

  useEffect(() => {
    if (cityIssuesResponse) {
      setCityData(cityIssuesResponse);
    }
  }, [cityIssuesResponse]);

  useEffect(() => {
    if (categoryIssuesResponse) {
      setCategoryData(categoryIssuesResponse);
    }
  }, [categoryIssuesResponse]);

  return (
    <MainLayout title="Analytics" subtitle="Issue Reporting Analytics">
      <div className="mb-4">
        <Button onClick={() => navigate("/authority-dashboard")} className="bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
          Back to Dashboard
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white/5 backdrop-blur-sm border-white/10 rounded-lg p-4">
          <h2 className="text-white/90 text-lg font-semibold mb-4">Major Cities Reporting Issues</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cityData}>
              <XAxis dataKey="city" stroke="#8884d8" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="issues" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white/5 backdrop-blur-sm border-white/10 rounded-lg p-4">
          <h2 className="text-white/90 text-lg font-semibold mb-4">Number of Issues by Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <XAxis dataKey="category" stroke="#82ca9d" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="issues" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </MainLayout>
  );
}
