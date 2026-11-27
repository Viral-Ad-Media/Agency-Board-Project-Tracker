import { Board } from "../components/Board";
import { WorkspaceBootstrapCard } from "../components/WorkspaceBootstrapCard";
import { MarketingHome } from "../components/marketing/MarketingHome";
import { createClient } from "../lib/supabase/server";
import { getBoardData, getCurrentWorkspace } from "../lib/workspace";

export default async function AgencyBoardPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return <MarketingHome />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <MarketingHome />;
  }

  const workspace = await getCurrentWorkspace(supabase);

  if (!workspace) {
    const defaultName =
      typeof user.user_metadata?.workspace_name === "string"
        ? user.user_metadata.workspace_name
        : "";
    return <WorkspaceBootstrapCard defaultName={defaultName} userEmail={user.email ?? ""} />;
  }

  const boardData = await getBoardData(supabase, workspace.id);

  return (
    <Board
      workspace={workspace}
      initialColumns={boardData.columns}
      initialMembers={boardData.members}
      initialTasks={boardData.tasks}
      initialProjects={boardData.projects}
      initialResourceTotals={boardData.resourceTotals}
      initialWorkspaceResources={boardData.workspaceResources}
      initialActivityLog={boardData.activityLog}
    />
  );
}
