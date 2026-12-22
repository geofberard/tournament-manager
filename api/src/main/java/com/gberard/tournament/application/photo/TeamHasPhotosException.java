package com.gberard.tournament.application.photo;

public class TeamHasPhotosException extends RuntimeException {

    public TeamHasPhotosException() {
        super("Supprimez les photos de cette équipe avant de pouvoir la supprimer.");
    }
}
