
CREATE POLICY "Public read post-covers" ON storage.objects FOR SELECT USING (bucket_id = 'post-covers');
CREATE POLICY "Public upload post-covers" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'post-covers');
CREATE POLICY "Public update post-covers" ON storage.objects FOR UPDATE USING (bucket_id = 'post-covers');
CREATE POLICY "Public delete post-covers" ON storage.objects FOR DELETE USING (bucket_id = 'post-covers');
