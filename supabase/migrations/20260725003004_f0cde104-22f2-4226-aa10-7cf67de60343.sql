
CREATE POLICY "Admins can update ticket attachments"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'ticket-attachments' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'ticket-attachments' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners or admins can delete ticket attachments"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'ticket-attachments'
  AND (owner = auth.uid() OR public.has_role(auth.uid(), 'admin'))
);
