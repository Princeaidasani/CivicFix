import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import MainLayout from "@/components/layouts/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { insertIssueSchema } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { FileUpload } from "@/components/ui/file-upload";
import { MapPin, Upload } from "lucide-react";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

// Extend the issue schema for the form
const reportIssueSchema = insertIssueSchema.extend({
  latitude: z.string().optional(),
  longitude: z.string().optional(),
});

type ReportIssueData = z.infer<typeof reportIssueSchema>;

export default function ReportIssuePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const queryClient = useQueryClient();
  
  // Form default values
  const form = useForm<ReportIssueData>({
    resolver: zodResolver(reportIssueSchema),
    defaultValues: {
      title: "",
      category: "pothole",
      description: "",
      address: "",
      latitude: "",
      longitude: "",
    },
  });
  
  // Handle file upload change
  const handleFileChange = (file: File | null) => {
    setPhotoFile(file);
  };
  
  // Get geolocation
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      toast({
        title: "Getting location...",
        description: "Please wait while we fetch your current location.",
      });
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          
          // Attempt to get address from coordinates using reverse geocoding
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
            .then(response => response.json())
            .then(data => {
              const address = data.display_name || "";
              form.setValue("address", address);
              form.setValue("latitude", latitude.toString());
              form.setValue("longitude", longitude.toString());
              
              toast({
                title: "Location found",
                description: "Your current location has been added to the form.",
              });
            })
            .catch(error => {
              console.error("Error getting address from coordinates:", error);
              form.setValue("latitude", latitude.toString());
              form.setValue("longitude", longitude.toString());
              
              toast({
                title: "Location coordinates found",
                description: "Got location coordinates, but couldn't get a readable address.",
              });
            });
        },
        (error) => {
          console.error("Error getting location:", error);
          toast({
            title: "Location error",
            description: "Could not get your current location. Please enter the address manually.",
            variant: "destructive",
          });
        }
      );
    } else {
      toast({
        title: "Location not supported",
        description: "Geolocation is not supported by your browser. Please enter the address manually.",
        variant: "destructive",
      });
    }
  };
  
  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: async (data: ReportIssueData) => {
      // Create form data to handle file upload
      const formData = new FormData();
      formData.append("data", JSON.stringify(data));
      if (photoFile) {
        formData.append("photo", photoFile);
      }
      
      // We need to use fetch directly here since we're submitting FormData
      const response = await fetch("/api/issues", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to submit report");
      }
      
      return await response.json();
    },
    onSuccess: () => {
      // Invalidate both queries to ensure fresh data
      queryClient.invalidateQueries({ queryKey: ["/api/my-issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/issues"] });
      
      toast({
        title: "Report submitted",
        description: "Your civic issue has been reported successfully.",
      });
      setLocation("/home");
    },
    onError: (error: Error) => {
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  const onSubmit = (data: ReportIssueData) => {
    submitMutation.mutate(data);
  };
  
  return (
    <MainLayout 
      title="Report an Issue" 
      subtitle="Notify authorities about civic problems in your community"
    >
      <Card className="max-w-2xl mx-auto shadow">
        <CardHeader>
          <CardTitle>Issue Details</CardTitle>
          <CardDescription>
            Fill in the information about the civic issue you've observed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pothole">Potholes</SelectItem>
                        <SelectItem value="streetlight">Streetlights</SelectItem>
                        <SelectItem value="graffiti">Graffiti</SelectItem>
                        <SelectItem value="dead_animal">Dead Stray Animals</SelectItem>
                        <SelectItem value="garbage">Overflowing Garbage Bins</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Brief title for the issue" {...field} />
                    </FormControl>
                    <FormDescription>
                      Provide a clear title that describes the issue
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <div className="flex space-x-2">
                      <FormControl>
                        <Input placeholder="123 Main St" {...field} />
                      </FormControl>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="icon"
                        onClick={getCurrentLocation}
                      >
                        <MapPin className="h-4 w-4" />
                      </Button>
                    </div>
                    <FormDescription>
                      Enter the address or use your current location
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Describe the issue in detail..." 
                        className="min-h-[120px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Provide details about the issue, severity, and any other relevant information
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="space-y-2">
                <Label htmlFor="photo">Photo</Label>
                <FileUpload 
                  onFileChange={handleFileChange}
                  accept="image/*"
                  maxSizeMB={10}
                />
                <p className="text-sm text-gray-500">
                  Upload a photo of the issue (optional)
                </p>
              </div>
              
              <Button 
                type="submit" 
                className="w-full"
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? (
                  <span className="flex items-center">
                    <Upload className="animate-spin mr-2 h-4 w-4" />
                    Submitting...
                  </span>
                ) : "Submit Report"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </MainLayout>
  );
}
