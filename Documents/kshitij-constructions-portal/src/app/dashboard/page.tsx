import { UserButton, auth } from "@clerk/nextjs";
import { supabase } from "@/lib/supabaseClient";

// Define a type for our project data for better type safety
interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string | null;
}

export default async function DashboardPage() {
  const { userId } = auth();

  if (!userId) {
    // This should be handled by middleware, but as a fallback
    return null;
  }

  // Fetch projects from Supabase
  const { data: projects, error } = await supabase
    .from('projects')
    .select('id, name, description, status')
    .eq('client_id', userId);

  if (error) {
    console.error("Error fetching projects:", error.message);
    return <div className="text-red-500">Error loading projects. Please try again later.</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold">Client Dashboard</h1>
          <p className="mt-2 text-gray-600">Welcome back! View your project updates below.</p>
        </div>
        <UserButton afterSignOutUrl="/" />
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-semibold mb-4">Your Projects</h2>
        {projects && projects.length > 0 ? (
          <div className="space-y-4">
            {projects.map((project: Project) => (
              <div key={project.id} className="border p-4 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-gray-800">{project.name}</h3>
                  <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                    project.status === 'In Progress' ? 'bg-yellow-200 text-yellow-800' :
                    project.status === 'Completed' ? 'bg-green-200 text-green-800' :
                    'bg-gray-200 text-gray-800'
                  }`}>
                    {project.status || 'N/A'}
                  </span>
                </div>
                <p className="text-gray-600 mt-2">{project.description || 'No description available.'}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">You currently have no projects assigned to you.</p>
        )}
      </div>
    </div>
  );
}
