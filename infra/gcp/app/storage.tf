resource "google_storage_bucket" "team_photos" {
  name                        = "${var.project_id}-team-photos"
  location                    = var.region
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  depends_on = [time_sleep.after_service_activation]
}

resource "google_storage_bucket_iam_member" "cloud_run_team_photos" {
  bucket = google_storage_bucket.team_photos.name
  role   = "roles/storage.objectUser"
  member = "serviceAccount:${google_service_account.cloud_run.email}"
}
