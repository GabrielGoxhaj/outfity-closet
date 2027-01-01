import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Lock, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { errorText } from "@/lib/messages";
import type { DisplayItem } from "./wardrobe-forms";

/** One item or outfit, with its actions. An item that is part of an outfit can't be deleted. */
export function DetailsDialog({
  entry,
  items,
  usedIn,
  editable,
  onEdit,
  onClose,
}: {
  entry: DisplayItem;
  items: DisplayItem[];
  /** Names of the outfits that contain this item. */
  usedIn: string[];
  editable: boolean;
  onEdit: () => void;
  onClose: () => void;
}) {
  const { language, t } = useI18n();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const isOutfit = !!entry.item_ids;
  const remove = useMutation({
    mutationFn: async () => {
      if (!isOutfit) {
        // This page may be out of date, so ask the database which outfits use the item.
        const used = await supabase.from("outfits").select("name").contains("item_ids", [entry.id]);
        if (used.error) throw used.error;
        if (used.data.length) throw Error(t.manage.usedIn(used.data.map((o) => o.name)));
      }
      const { error } = await supabase
        .from(isOutfit ? "outfits" : "clothing_items")
        .delete()
        .eq("id", entry.id);
      if (error) throw error;
      // The entry is gone either way; a photo left behind is not worth an error.
      if (entry.image_path) await supabase.storage.from("wardrobe").remove([entry.image_path]);
    },
    onSuccess: async () => {
      toast.success(isOutfit ? t.manage.outfitDeleted : t.manage.itemDeleted);
      onClose();
      await qc.invalidateQueries({ queryKey: ["wardrobe"] });
    },
    onError: async (e) => {
      toast.error(errorText(e, t));
      setConfirming(false);
      await qc.invalidateQueries({ queryKey: ["wardrobe"] });
    },
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="outfity-dialog detail-dialog">
        <DialogTitle>{entry.name}</DialogTitle>
        <DialogDescription>
          {t.categories[entry.category] ?? entry.category}{" "}
          {entry.size && `· ${t.locker.size(entry.size)}`}
        </DialogDescription>
        <img className="detail-image" src={entry.image} alt={entry.name} />
        {entry.description && <p>{entry.description}</p>}
        {entry.price != null && (
          <p>
            {t.locker.price}: {entry.price.toLocaleString(language)}
          </p>
        )}
        {entry.bought_on && (
          <p>
            {t.locker.purchased}:{" "}
            {new Date(`${entry.bought_on}T00:00`).toLocaleDateString(language, {
              dateStyle: "medium",
            })}
          </p>
        )}
        {entry.url && (
          <a className="small-button" href={entry.url} target="_blank" rel="noopener noreferrer">
            {t.locker.viewOriginal} <ExternalLink size={16} />
          </a>
        )}
        {entry.item_ids && (
          <div className="detail-pieces">
            {items
              .filter((i) => entry.item_ids?.includes(i.id))
              .map((i) => (
                <div key={i.id}>
                  <img src={i.image} alt={i.name} />
                  <span>{i.name}</span>
                </div>
              ))}
          </div>
        )}
        {editable && usedIn.length > 0 && (
          <p className="locked-note" id="locked-note">
            <Lock size={16} aria-hidden />
            {t.manage.usedIn(usedIn)}
          </p>
        )}
        {editable && (
          <div className="detail-actions">
            <button className="primary-button" onClick={onEdit}>
              <Pencil size={16} />
              {t.manage.edit}
            </button>
            <button
              className="delete-button"
              disabled={usedIn.length > 0}
              aria-describedby={usedIn.length ? "locked-note" : undefined}
              onClick={() => setConfirming(true)}
            >
              {usedIn.length ? <Lock size={16} /> : <Trash2 size={16} />}
              {t.manage.delete}
            </button>
          </div>
        )}
        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent className="outfity-dialog auth-dialog">
            <AlertDialogTitle>{t.manage.confirm(entry.name)}</AlertDialogTitle>
            <AlertDialogDescription>
              {isOutfit ? t.manage.confirmOutfit : t.manage.confirmItem}
            </AlertDialogDescription>
            <div className="detail-actions">
              <AlertDialogCancel className="small-button" disabled={remove.isPending}>
                {t.manage.cancel}
              </AlertDialogCancel>
              <button
                className="delete-button solid"
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                <Trash2 size={16} />
                {remove.isPending ? t.manage.deleting : t.manage.delete}
              </button>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
