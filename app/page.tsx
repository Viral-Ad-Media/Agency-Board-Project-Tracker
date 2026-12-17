import { Board } from "../components/Board";
import { WorkspaceBootstrapCard } from "../components/WorkspaceBootstrapCard";
import { MarketingHome } from "../components/marketing/MarketingHome";
import { getServerSession } from "../lib/auth";
import { isDatabaseConfigured } from "../lib/db";
import {
  getBoardDataForWorkspace,
  getCurrentWorkspaceForUser,
} from "../lib/workspace-server";

export const dynamic = "force-dynamic";

export default async function AgencyBoardPage() {
  if (!isDatabaseConfigured()) {
    return <MarketingHome />;
  }

  const session = await getServerSession();
  if (!session?.user) {
    return <MarketingHome />;
  }

  const workspace = await getCurrentWorkspaceForUser({
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  });

  if (!workspace) {
    return <WorkspaceBootstrapCard defaultName="" userEmail={session.user.email} />;
  }

  const boardData = await getBoardDataForWorkspace(workspace.id);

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
