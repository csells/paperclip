import { useState, useEffect, Fragment } from "react";
import { Folder, File, ChevronRight, Home } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FsEntry {
  name: string;
  path: string;
  isDir: boolean;
}

interface FsResponse {
  path: string;
  entries: FsEntry[];
}

async function lsDir(dirPath: string): Promise<FsResponse> {
  const url = dirPath
    ? `/api/fs/ls?path=${encodeURIComponent(dirPath)}`
    : "/api/fs/ls";
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "Failed to read directory");
  }
  return res.json() as Promise<FsResponse>;
}

interface FolderPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (path: string) => void;
}

export function FolderPickerModal({ open, onOpenChange, onSelect }: FolderPickerModalProps) {
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [entries, setEntries] = useState<FsEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = async (dirPath: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await lsDir(dirPath);
      setCurrentPath(data.path);
      setEntries(data.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read directory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && currentPath === null) {
      navigate("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      setCurrentPath(null);
      setEntries([]);
      setError(null);
    }
  }, [open]);

  const breadcrumbs = currentPath ? currentPath.split("/").filter(Boolean) : [];

  const goToBreadcrumb = (index: number) => {
    navigate("/" + breadcrumbs.slice(0, index + 1).join("/"));
  };

  const goToParent = () => {
    if (!currentPath || currentPath === "/") return;
    const parent = currentPath.split("/").slice(0, -1).join("/") || "/";
    navigate(parent);
  };

  const handleSelect = (path: string) => {
    onSelect(path);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">Browse server filesystem</DialogTitle>
        </DialogHeader>

        {/* Breadcrumb */}
        <div className="flex items-center gap-0.5 text-xs font-mono overflow-x-auto whitespace-nowrap pb-1 border-b border-border">
          <button
            type="button"
            className="flex items-center gap-1 px-1 py-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground shrink-0"
            onClick={() => navigate("/")}
          >
            <Home className="h-3 w-3" />
          </button>
          {breadcrumbs.map((crumb, i) => (
            <Fragment key={i}>
              <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />
              <button
                type="button"
                className={cn(
                  "px-1 py-0.5 rounded hover:bg-accent hover:text-foreground shrink-0",
                  i === breadcrumbs.length - 1
                    ? "text-foreground font-medium"
                    : "text-muted-foreground",
                )}
                onClick={() => goToBreadcrumb(i)}
              >
                {crumb}
              </button>
            </Fragment>
          ))}
        </div>

        {/* File list */}
        <div className="h-72 overflow-y-auto rounded-md border border-border">
          {loading && (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
              Loading…
            </div>
          )}
          {error && (
            <div className="flex items-center justify-center h-full text-xs text-destructive px-4 text-center">
              {error}
            </div>
          )}
          {!loading && !error && (
            <div>
              {currentPath && currentPath !== "/" && (
                <button
                  type="button"
                  className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-accent text-muted-foreground text-left"
                  onClick={goToParent}
                >
                  <Folder className="h-4 w-4 shrink-0" />
                  <span className="font-mono">..</span>
                </button>
              )}
              {entries.length === 0 && (
                <div className="flex items-center justify-center h-20 text-xs text-muted-foreground">
                  Empty directory
                </div>
              )}
              {entries.map((entry) => (
                <button
                  key={entry.path}
                  type="button"
                  className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-accent text-left"
                  onClick={() => entry.isDir ? navigate(entry.path) : handleSelect(entry.path)}
                >
                  {entry.isDir
                    ? <Folder className="h-4 w-4 text-blue-400 shrink-0" />
                    : <File className="h-4 w-4 text-muted-foreground shrink-0" />
                  }
                  <span className="font-mono truncate">{entry.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!currentPath}
            onClick={() => currentPath && handleSelect(currentPath)}
          >
            Select this folder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Small "Browse" button that opens the server filesystem picker.
 * Pass `onSelect` to receive the chosen path.
 */
export function ChoosePathButton({
  className,
  onSelect,
}: {
  className?: string;
  onSelect?: (path: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={cn(
          "inline-flex items-center rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground hover:bg-accent/50 transition-colors shrink-0",
          className,
        )}
        onClick={() => setOpen(true)}
      >
        Browse
      </button>
      <FolderPickerModal
        open={open}
        onOpenChange={setOpen}
        onSelect={(path) => {
          onSelect?.(path);
        }}
      />
    </>
  );
}
